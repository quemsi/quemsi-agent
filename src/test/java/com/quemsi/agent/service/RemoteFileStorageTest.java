package com.quemsi.agent.service;

import static org.assertj.core.api.Assertions.assertThat;

import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import com.quemsi.agent.service.remote.RemoteFileClient;
import com.quemsi.commons.util.FileNameUtil;
import com.quemsi.model.dto.DataFile;
import com.quemsi.model.flow.DataPackage;
import com.quemsi.model.flow.DataPackageFile;

class RemoteFileStorageTest {

	@TempDir
	Path tempDir;

	@Test
	void storeAndGetUseS3StyleRemotePath() throws Exception {
		System.setProperty("quemsi.temp-dir", tempDir.toString());
		RecordingClient client = new RecordingClient();
		RemoteFileStorage storage = new RemoteFileStorage("sftp-store", "/uploads", "SFTP", client);
		storage.setRootPath("daily");
		storage.setUtil(new FileNameUtil());

		Path source = tempDir.resolve("backup.sql");
		Files.writeString(source, "hello");
		DataPackage pkg = new DataPackageFile("backup.sql", source.toFile(), Files.size(source), "text/plain", false);
		storage.store(null, "orders", List.of(pkg), 7L);

		assertThat(client.puts).containsExactly("/uploads/daily/orders/backup-7.sql");
		assertThat(new String(client.files.get("/uploads/daily/orders/backup-7.sql"), StandardCharsets.UTF_8))
				.isEqualTo("hello");

		DataFile file = new DataFile();
		file.setName("backup.sql");
		file.setDir("orders");
		file.setVersion(7L);
		file.setContentType("text/plain");
		List<DataPackage> restored = storage.getFiles(null, List.of(file));
		assertThat(restored).hasSize(1);
		assertThat(new String(restored.get(0).getInputStream().readAllBytes(), StandardCharsets.UTF_8)).isEqualTo("hello");
		assertThat(client.gets).contains("/uploads/daily/orders/backup-7.sql");
	}

	private static class RecordingClient implements RemoteFileClient {
		private final Map<String, byte[]> files = new HashMap<>();
		private final List<String> puts = new ArrayList<>();
		private final List<String> gets = new ArrayList<>();

		@Override
		public void connect() {
		}

		@Override
		public void mkdirs(String path) {
		}

		@Override
		public void put(String path, InputStream in) throws IOException {
			puts.add(path);
			files.put(path, in.readAllBytes());
		}

		@Override
		public void get(String path, OutputStream out) throws IOException {
			gets.add(path);
			out.write(files.get(path));
		}

		@Override
		public void delete(String path) {
			files.remove(path);
		}

		@Override
		public boolean exists(String path) {
			return files.containsKey(path) || "/uploads".equals(path);
		}

		@Override
		public boolean isDirectory(String path) {
			return "/uploads".equals(path);
		}

		@Override
		public void close() {
		}
	}
}
