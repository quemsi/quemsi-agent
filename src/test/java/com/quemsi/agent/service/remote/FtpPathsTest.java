package com.quemsi.agent.service.remote;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.io.IOException;

import org.junit.jupiter.api.Test;

class FtpPathsTest {

	@Test
	void mapsDrivePathsOntoLoginHome() throws Exception {
		assertThat(FtpPaths.resolve("/home/ftpuser", "/")).isEqualTo("/home/ftpuser");
		assertThat(FtpPaths.resolve("/home/ftpuser", "/backup")).isEqualTo("/home/ftpuser/backup");
		assertThat(FtpPaths.resolve("/home/ftpuser", "/ftp/files")).isEqualTo("/home/ftpuser/ftp/files");
		assertThat(FtpPaths.resolve("/home/ftpuser", "ftp/files")).isEqualTo("/home/ftpuser/ftp/files");
	}

	@Test
	void keepsPathsThatAlreadyIncludeTheLoginHome() throws Exception {
		assertThat(FtpPaths.resolve("/home/ftpuser", "/home/ftpuser/ftp/files"))
				.isEqualTo("/home/ftpuser/ftp/files");
	}

	@Test
	void leavesChrootedRootUnchanged() throws Exception {
		assertThat(FtpPaths.resolve("/", "/backup")).isEqualTo("/backup");
		assertThat(FtpPaths.resolve("/", "/")).isEqualTo("/");
	}

	@Test
	void rejectsEscapesAboveTheLoginRoot() {
		assertThatThrownBy(() -> FtpPaths.resolve("/home/ftpuser", "/../backup"))
				.isInstanceOf(IOException.class)
				.hasMessageContaining("ftp-path-outside-root");
		assertThatThrownBy(() -> FtpPaths.resolve("/home/ftpuser", "/home/ftpuser/../backup"))
				.isInstanceOf(IOException.class)
				.hasMessageContaining("ftp-path-outside-root");
	}
}
