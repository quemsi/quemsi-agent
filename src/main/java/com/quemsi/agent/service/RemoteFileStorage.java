package com.quemsi.agent.service;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.Map;

import com.quemsi.agent.service.remote.RemoteFileClient;
import com.quemsi.commons.util.Exceptions;
import com.quemsi.commons.util.FileNameUtil;
import com.quemsi.commons.util.LogMessage;
import com.quemsi.commons.util.StringUtils;
import com.quemsi.model.dto.DataFile;
import com.quemsi.model.flow.DataPackage;
import com.quemsi.model.flow.DataPackageFile;
import com.quemsi.model.flow.Flow;
import com.quemsi.model.flow.FlowContext;
import com.quemsi.model.flow.out.Storage;
import com.quemsi.model.util.QuemsiTemp;

import lombok.Setter;

public class RemoteFileStorage implements Storage {
	private final String name;
	private final String storageRoot;
	private final String typeLabel;
	private final RemoteFileClient client;
	@Setter
	private String retentionPolicy;
	@Setter
	private Long usedSize;
	@Setter
	private Long capacity;
	@Setter
	private String rootPath;
	@Setter
	private FileNameUtil util;
	@Setter
	private AgentBatchedLogger agentBatchedLogger;

	public RemoteFileStorage(String name, String storageRoot, String typeLabel, RemoteFileClient client) {
		this.name = name;
		this.storageRoot = storageRoot;
		this.typeLabel = typeLabel;
		this.client = client;
	}

	private Long getFlowExecutionId(FlowContext context) {
		return context != null && context.getExecution() != null ? context.getExecution().getId() : null;
	}

	private Long getFlowExecutionStepId(FlowContext context) {
		return context != null && context.getCurrentStep() != null ? context.getCurrentStep().getId() : null;
	}

	private synchronized void ensureConnected() {
		try {
			client.connect();
		} catch (IOException e) {
			throw Exceptions.server("unable-to-connect-remote-drive").withExtra("name", name).withCause(e).get();
		}
	}

	private String folder() {
		return StringUtils.trim(StringUtils.ensureSeperator(storageRoot, rootPath), "/", null);
	}

	private String remotePath(String... parts) {
		return "/" + StringUtils.buildPath("/", concat(folder(), parts));
	}

	private String[] concat(String folder, String... parts) {
		String[] all = new String[parts.length + 1];
		all[0] = folder;
		System.arraycopy(parts, 0, all, 1, parts.length);
		return all;
	}

	@Override
	public String getName() {
		return name;
	}

	@Override
	public boolean recordFiles() {
		return true;
	}

	@Override
	public String getRootPath() {
		return StringUtils.ensureSeperator(storageRoot, rootPath);
	}

	@Override
	public void init(Flow f) {
		ensureConnected();
		try {
			client.mkdirs(getRootPath());
		} catch (IOException e) {
			throw Exceptions.server("cannot-initialize-output-folder").withExtra("dirPath", getRootPath()).withCause(e)
					.get();
		}
	}

	@Override
	public void store(FlowContext context, String dataName, List<DataPackage> dataPackages, Long version) {
		if (dataPackages.isEmpty()) {
			throw Exceptions.badRequest("datapackages-empty").withExtra("versionId", version).get();
		}
		ensureConnected();
		Long flowExecutionId = getFlowExecutionId(context);
		Long flowExecutionStepId = getFlowExecutionStepId(context);
		if (context != null) {
			context.logStepInfo(context.getCurrentStep(),
					LogMessage.info("Storing {} files to {}", dataPackages.size(), typeLabel));
		}
		dataPackages.forEach(dp -> {
			String remote = remotePath(dataName, util.versionedFileName(dp.getName(), version));
			try (InputStream in = dp.getInputStream()) {
				client.put(remote, in);
				if (agentBatchedLogger != null) {
					agentBatchedLogger.logInfo(flowExecutionId, flowExecutionStepId,
							LogMessage.info("Stored file {} to {} at {}", dp.getName(), typeLabel, remote));
				}
			} catch (Exception e) {
				throw Exceptions.server("error-storing-file-to-remote-drive").withExtra("fileName", dp.getName())
						.withExtra("path", remote).withCause(e).get();
			}
		});
	}

	@Override
	public List<DataPackage> getFiles(FlowContext context, List<DataFile> files) throws IOException {
		ensureConnected();
		return files.stream().<DataPackage>map(f -> {
			String versionedFileName = util.versionedFileName(f.getName(), f.getVersion());
			String remote = remotePath(f.getDir(), versionedFileName);
			try {
				if (!client.exists(remote)) {
					throw Exceptions.notFound("file-not-found").withExtra("path", remote)
							.withExtra("versionedFileName", versionedFileName).get();
				}
				Path downloaded = Files.createTempFile("quemsi-remote-", ".bin");
				Path temp;
				try (var out = Files.newOutputStream(downloaded)) {
					client.get(remote, out);
				}
				try (var in = Files.newInputStream(downloaded)) {
					temp = QuemsiTemp.spoolToTempFile(in, "quemsi-remote-", ".bin");
				} finally {
					Files.deleteIfExists(downloaded);
				}
				String contentType = f.getContentType();
				if (contentType == null || contentType.isEmpty()) {
					contentType = util.getFileType(versionedFileName);
				}
				return new DataPackageFile(f.getName(), temp.toFile(), temp.toFile().length(), contentType, true);
			} catch (RuntimeException e) {
				throw e;
			} catch (Exception e) {
				throw Exceptions.server("unable-to-reach-remote-drive").withCause(e).get();
			}
		}).toList();
	}

	@Override
	public void deleteFile(String dir, String fileName) throws IOException {
		ensureConnected();
		client.delete(remotePath(dir, fileName));
	}

	@Override
	public boolean isReady() {
		try {
			ensureConnected();
			return client.exists(storageRoot) || client.isDirectory(storageRoot) || "/".equals(storageRoot);
		} catch (Exception e) {
			return false;
		}
	}

	@Override
	public void fillDetails(Map<String, Object> props) {
		props.put("name", name);
		props.put("type", Storage.class.getSimpleName());
		props.put("storageRoot", storageRoot);
		props.put("rootPath", rootPath);
		props.put("retentionPolicy", retentionPolicy);
		props.put("capacity", capacity);
		props.put("usedSize", usedSize);
	}
}
