package com.quemsi.agent.service.cmd;

import org.springframework.beans.factory.annotation.Autowired;

import com.quemsi.agent.api.ApiManager;
import com.quemsi.agent.service.AgentBatchedLogger;
import com.quemsi.agent.service.remote.FtpRemoteFileClient;
import com.quemsi.commons.util.LogMessage;
import com.quemsi.commons.util.SecretMask;
import com.quemsi.commons.util.StringUtils;
import com.quemsi.model.dto.FtpTlsMode;
import com.quemsi.model.dto.agent.TestFtpDrive;
import com.quemsi.model.dto.agent.onapi.TestFtpDriveResult;
import com.quemsi.model.flow.out.FtpDrive;

public class ExecuteTestFtpDrive {
	@Autowired
	private ApiManager apiManager;
	@Autowired
	private AgentBatchedLogger agentBatchedLogger;

	public void execute(TestFtpDrive cmd) {
		agentBatchedLogger.logInfo(null, null, LogMessage.info("Executing test FTP drive host={} user={}", cmd.getHost(),
				SecretMask.forLog(cmd.getUsername(), cmd.isUseEnvVar())));

		TestFtpDriveResult.TestFtpDriveResultBuilder builder = TestFtpDriveResult.builder()
				.correlationId(cmd.getCorrelationId());

		String username = cmd.getUsername();
		String password = cmd.getPassword();
		if (cmd.isUseEnvVar()) {
			username = System.getenv(username);
			password = System.getenv(password);
			if (StringUtils.isEmptyOrNull(username) || StringUtils.isEmptyOrNull(password)) {
				apiManager.send(builder.success(false).errorCode(400).errorMessage("environment-vars-not-set").build());
				return;
			}
		}

		FtpDrive drive = new FtpDrive();
		drive.setHost(cmd.getHost());
		drive.setPort(cmd.getPort() > 0 ? cmd.getPort() : (cmd.getTlsMode() == FtpTlsMode.IMPLICIT ? 990 : 21));
		drive.setUsername(username);
		drive.setPassword(password);
		drive.setPassiveMode(cmd.isPassiveMode());
		drive.setTlsMode(cmd.getTlsMode() == null ? FtpTlsMode.NONE : cmd.getTlsMode());
		drive.setStorageRoot(StringUtils.isEmptyOrNull(cmd.getStorageRoot()) ? "/" : cmd.getStorageRoot());

		FtpRemoteFileClient client = new FtpRemoteFileClient(drive);
		try {
			client.connect();
			String root = drive.getStorageRoot();
			if (!client.exists(root) && !client.isDirectory(root) && !"/".equals(root)) {
				apiManager.send(builder.success(false).errorCode(404).errorMessage("ftp-storage-root-not-found").build());
				return;
			}
			apiManager.send(builder.success(true).message("FTP connection successful").build());
		} catch (Exception ex) {
			apiManager.send(builder.success(false).errorCode(500)
					.errorMessage(ex.getMessage() != null ? ex.getMessage() : "ftp-drive-test-failed").build());
		} finally {
			client.close();
		}
	}
}
