package com.quemsi.agent.service.cmd;

import org.springframework.beans.factory.annotation.Autowired;

import com.quemsi.agent.api.ApiManager;
import com.quemsi.agent.service.AgentBatchedLogger;
import com.quemsi.agent.service.remote.SftpRemoteFileClient;
import com.quemsi.commons.util.LogMessage;
import com.quemsi.commons.util.SecretMask;
import com.quemsi.commons.util.StringUtils;
import com.quemsi.model.dto.SftpAuthType;
import com.quemsi.model.dto.agent.TestSftpDrive;
import com.quemsi.model.dto.agent.onapi.TestSftpDriveResult;
import com.quemsi.model.flow.out.SftpDrive;

public class ExecuteTestSftpDrive {
	@Autowired
	private ApiManager apiManager;
	@Autowired
	private AgentBatchedLogger agentBatchedLogger;

	public void execute(TestSftpDrive cmd) {
		agentBatchedLogger.logInfo(null, null, LogMessage.info("Executing test SFTP drive host={} user={}", cmd.getHost(),
				SecretMask.forLog(cmd.getUsername(), cmd.isUseEnvVar())));

		TestSftpDriveResult.TestSftpDriveResultBuilder builder = TestSftpDriveResult.builder()
				.correlationId(cmd.getCorrelationId());

		String username = cmd.getUsername();
		String password = cmd.getPassword();
		String privateKey = cmd.getPrivateKey();
		String passphrase = cmd.getPassphrase();
		if (cmd.isUseEnvVar()) {
			username = System.getenv(username);
			password = resolveEnv(password);
			privateKey = resolveEnv(privateKey);
			passphrase = resolveEnv(passphrase);
			if (StringUtils.isEmptyOrNull(username)
					|| (cmd.getAuthType() == SftpAuthType.PRIVATE_KEY && StringUtils.isEmptyOrNull(privateKey))
					|| (cmd.getAuthType() != SftpAuthType.PRIVATE_KEY && StringUtils.isEmptyOrNull(password))) {
				apiManager.send(builder.success(false).errorCode(400).errorMessage("environment-vars-not-set").build());
				return;
			}
		}

		SftpDrive drive = new SftpDrive();
		drive.setHost(cmd.getHost());
		drive.setPort(cmd.getPort() > 0 ? cmd.getPort() : 22);
		drive.setUsername(username);
		drive.setAuthType(cmd.getAuthType() == null ? SftpAuthType.PASSWORD : cmd.getAuthType());
		drive.setPassword(password);
		drive.setPrivateKey(privateKey);
		drive.setPassphrase(passphrase);
		drive.setHostKeyFingerprint(cmd.getHostKeyFingerprint());
		drive.setStorageRoot(StringUtils.isEmptyOrNull(cmd.getStorageRoot()) ? "/" : cmd.getStorageRoot());

		SftpRemoteFileClient client = new SftpRemoteFileClient(drive);
		try {
			client.connect();
			String fingerprint = client.getObservedFingerprint();
			if (!StringUtils.isEmptyOrNull(cmd.getHostKeyFingerprint())
					&& fingerprint != null
					&& !normalize(cmd.getHostKeyFingerprint()).equals(normalize(fingerprint))) {
				apiManager.send(builder.success(false).errorCode(400).errorMessage("sftp-host-key-mismatch")
						.hostKeyFingerprint(fingerprint).build());
				return;
			}
			String root = drive.getStorageRoot();
			if (!client.exists(root) && !client.isDirectory(root) && !"/".equals(root)) {
				apiManager.send(builder.success(false).errorCode(404).errorMessage("sftp-storage-root-not-found")
						.hostKeyFingerprint(fingerprint).build());
				return;
			}
			apiManager.send(builder.success(true).message("SFTP connection successful").hostKeyFingerprint(fingerprint)
					.build());
		} catch (Exception ex) {
			apiManager.send(builder.success(false).errorCode(500)
					.errorMessage(ex.getMessage() != null ? ex.getMessage() : "sftp-drive-test-failed").build());
		} finally {
			client.close();
		}
	}

	private String resolveEnv(String name) {
		return StringUtils.isEmptyOrNull(name) ? name : System.getenv(name);
	}

	private String normalize(String fingerprint) {
		return fingerprint == null ? "" : fingerprint.replace(":", "").replace("SHA256:", "").trim().toLowerCase();
	}
}
