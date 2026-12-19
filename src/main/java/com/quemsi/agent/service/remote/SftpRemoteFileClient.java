package com.quemsi.agent.service.remote;

import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.PublicKey;

import com.quemsi.commons.util.StringUtils;
import com.quemsi.model.dto.SftpAuthType;
import com.quemsi.model.flow.out.SftpDrive;

import net.schmizz.sshj.SSHClient;
import net.schmizz.sshj.sftp.SFTPClient;
import net.schmizz.sshj.sftp.SFTPException;
import net.schmizz.sshj.transport.verification.HostKeyVerifier;
import net.schmizz.sshj.userauth.keyprovider.KeyProvider;

public class SftpRemoteFileClient implements RemoteFileClient {
	private final SftpDrive drive;
	private SSHClient ssh;
	private SFTPClient sftp;
	private String observedFingerprint;

	public SftpRemoteFileClient(SftpDrive drive) {
		this.drive = drive;
	}

	public String getObservedFingerprint() {
		return observedFingerprint;
	}

	@Override
	public void connect() throws IOException {
		if (ssh != null && ssh.isConnected() && sftp != null) {
			return;
		}
		close();
		ssh = new SSHClient();
		ssh.setConnectTimeout(10000);
		ssh.addHostKeyVerifier(hostKeyVerifier());
		ssh.connect(drive.getHost(), drive.getPort() > 0 ? drive.getPort() : 22);
		if (drive.getAuthType() == SftpAuthType.PRIVATE_KEY) {
			ssh.authPublickey(drive.getUsername(), loadPrivateKey());
		} else {
			ssh.authPassword(drive.getUsername(), drive.getPassword());
		}
		sftp = ssh.newSFTPClient();
	}

	private HostKeyVerifier hostKeyVerifier() {
		String expected = StringUtils.isEmptyOrNull(drive.getHostKeyFingerprint()) ? null
				: normalizeFingerprint(drive.getHostKeyFingerprint());
		return new HostKeyVerifier() {
			@Override
			public boolean verify(String hostname, int port, PublicKey key) {
				observedFingerprint = fingerprint(key);
				if (expected == null) {
					return true;
				}
				return expected.equals(normalizeFingerprint(observedFingerprint));
			}

			@Override
			public java.util.List<String> findExistingAlgorithms(String hostname, int port) {
				return java.util.List.of();
			}
		};
	}

	private KeyProvider loadPrivateKey() throws IOException {
		Path temp = Files.createTempFile("quemsi-sftp-", ".key");
		try {
			Files.writeString(temp, drive.getPrivateKey(), StandardCharsets.UTF_8);
			if (StringUtils.isEmptyOrNull(drive.getPassphrase())) {
				return ssh.loadKeys(temp.toString());
			}
			return ssh.loadKeys(temp.toString(), drive.getPassphrase());
		} finally {
			Files.deleteIfExists(temp);
		}
	}

	static String fingerprint(PublicKey key) {
		try {
			return net.schmizz.sshj.common.SecurityUtils.getFingerprint(key);
		} catch (Exception e) {
			return null;
		}
	}

	private static String normalizeFingerprint(String fingerprint) {
		return fingerprint == null ? "" : fingerprint.replace(":", "").replace("SHA256:", "").trim().toLowerCase();
	}

	@Override
	public void mkdirs(String path) throws IOException {
		String normalized = normalize(path);
		if (StringUtils.isEmptyOrNull(normalized) || "/".equals(normalized)) {
			return;
		}
		String[] parts = normalized.split("/");
		String current = normalized.startsWith("/") ? "" : ".";
		for (String part : parts) {
			if (StringUtils.isEmptyOrNull(part)) {
				continue;
			}
			current = current.isEmpty() || "/".equals(current) ? "/" + part
					: (".".equals(current) ? part : current + "/" + part);
			if (!exists(current)) {
				sftp.mkdir(current);
			}
		}
	}

	@Override
	public void put(String path, InputStream in) throws IOException {
		String normalized = normalize(path);
		int slash = normalized.lastIndexOf('/');
		if (slash > 0) {
			mkdirs(normalized.substring(0, slash));
		}
		Path temp = Files.createTempFile("quemsi-sftp-put-", ".bin");
		try {
			Files.copy(in, temp, java.nio.file.StandardCopyOption.REPLACE_EXISTING);
			sftp.put(temp.toString(), normalized);
		} finally {
			Files.deleteIfExists(temp);
		}
	}

	@Override
	public void get(String path, OutputStream out) throws IOException {
		Path temp = Files.createTempFile("quemsi-sftp-get-", ".bin");
		try {
			sftp.get(normalize(path), temp.toString());
			Files.copy(temp, out);
		} finally {
			Files.deleteIfExists(temp);
		}
	}

	@Override
	public void delete(String path) throws IOException {
		try {
			sftp.rm(normalize(path));
		} catch (SFTPException e) {
			if (e.getStatusCode() != net.schmizz.sshj.sftp.Response.StatusCode.NO_SUCH_FILE) {
				throw e;
			}
		}
	}

	@Override
	public boolean exists(String path) throws IOException {
		try {
			sftp.stat(normalize(path));
			return true;
		} catch (SFTPException e) {
			if (e.getStatusCode() == net.schmizz.sshj.sftp.Response.StatusCode.NO_SUCH_FILE) {
				return false;
			}
			throw e;
		}
	}

	@Override
	public boolean isDirectory(String path) throws IOException {
		try {
			return sftp.stat(normalize(path)).getType() == net.schmizz.sshj.sftp.FileMode.Type.DIRECTORY;
		} catch (SFTPException e) {
			if (e.getStatusCode() == net.schmizz.sshj.sftp.Response.StatusCode.NO_SUCH_FILE) {
				return false;
			}
			throw e;
		}
	}

	@Override
	public void close() {
		try {
			if (sftp != null) {
				sftp.close();
			}
		} catch (IOException ignored) {
		}
		try {
			if (ssh != null) {
				ssh.disconnect();
			}
		} catch (IOException ignored) {
		}
	}

	private String normalize(String path) {
		if (StringUtils.isEmptyOrNull(path)) {
			return "/";
		}
		return path.replace('\\', '/');
	}
}
