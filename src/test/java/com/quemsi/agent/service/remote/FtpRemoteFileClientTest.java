package com.quemsi.agent.service.remote;

import static org.assertj.core.api.Assertions.assertThat;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;

import org.apache.ftpserver.FtpServer;
import org.apache.ftpserver.FtpServerFactory;
import org.apache.ftpserver.ftplet.UserManager;
import org.apache.ftpserver.listener.ListenerFactory;
import org.apache.ftpserver.usermanager.PropertiesUserManagerFactory;
import org.apache.ftpserver.usermanager.impl.BaseUser;
import org.apache.ftpserver.usermanager.impl.WritePermission;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import com.quemsi.model.dto.FtpTlsMode;
import com.quemsi.model.flow.out.FtpDrive;

class FtpRemoteFileClientTest {

	@TempDir
	Path home;

	private FtpServer server;
	private FtpRemoteFileClient client;
	private int port;

	@BeforeEach
	void setUp() throws Exception {
		PropertiesUserManagerFactory userManagerFactory = new PropertiesUserManagerFactory();
		UserManager userManager = userManagerFactory.createUserManager();
		BaseUser user = new BaseUser();
		user.setName("quemsi");
		user.setPassword("quemsiPass");
		user.setHomeDirectory(home.toString());
		user.setEnabled(true);
		user.setAuthorities(java.util.List.of(new WritePermission()));
		userManager.save(user);

		ListenerFactory listenerFactory = new ListenerFactory();
		listenerFactory.setPort(0);
		FtpServerFactory serverFactory = new FtpServerFactory();
		serverFactory.setUserManager(userManager);
		serverFactory.addListener("default", listenerFactory.createListener());
		server = serverFactory.createServer();
		server.start();
		port = serverFactory.getListener("default").getPort();

		FtpDrive drive = new FtpDrive();
		drive.setHost("127.0.0.1");
		drive.setPort(port);
		drive.setUsername("quemsi");
		drive.setPassword("quemsiPass");
		drive.setPassiveMode(true);
		drive.setTlsMode(FtpTlsMode.NONE);
		drive.setStorageRoot("/");
		client = new FtpRemoteFileClient(drive);
		client.connect();
	}

	@AfterEach
	void tearDown() {
		if (client != null) {
			client.close();
		}
		if (server != null) {
			server.stop();
		}
	}

	@Test
	void mkdirsCreatesNestedFoldersFromWritableRootAndPutSucceeds() throws Exception {
		client.mkdirs("/backups/quemsiapi");

		assertThat(client.isDirectory("/backups")).isTrue();
		assertThat(client.isDirectory("/backups/quemsiapi")).isTrue();
		assertThat(client.exists("/backups")).isTrue();
		assertThat(Files.isDirectory(home.resolve("backups/quemsiapi"))).isTrue();

		byte[] payload = "backup".getBytes(StandardCharsets.UTF_8);
		client.put("/backups/quemsiapi/quemsiapi-1787.zip", new ByteArrayInputStream(payload));

		assertThat(client.exists("/backups/quemsiapi/quemsiapi-1787.zip")).isTrue();
		ByteArrayOutputStream out = new ByteArrayOutputStream();
		client.get("/backups/quemsiapi/quemsiapi-1787.zip", out);
		assertThat(out.toByteArray()).isEqualTo(payload);
	}

	@Test
	void mkdirsIsIdempotentForExistingEmptyDirectory() throws Exception {
		Files.createDirectories(home.resolve("backups"));

		client.mkdirs("/backups");
		client.mkdirs("/backups/quemsiapi");

		assertThat(client.isDirectory("/backups/quemsiapi")).isTrue();
	}
}
