package com.quemsi.agent.service.remote;

import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;

import org.apache.commons.net.ftp.FTP;
import org.apache.commons.net.ftp.FTPClient;
import org.apache.commons.net.ftp.FTPFile;
import org.apache.commons.net.ftp.FTPSClient;

import com.quemsi.commons.util.StringUtils;
import com.quemsi.model.dto.FtpTlsMode;
import com.quemsi.model.flow.out.FtpDrive;

public class FtpRemoteFileClient implements RemoteFileClient {
	private final FtpDrive drive;
	private FTPClient ftp;
	private String ftpRoot = "/";

	public FtpRemoteFileClient(FtpDrive drive) {
		this.drive = drive;
	}

	@Override
	public void connect() throws IOException {
		if (ftp != null && ftp.isConnected()) {
			return;
		}
		close();
		FtpTlsMode tlsMode = drive.getTlsMode() == null ? FtpTlsMode.NONE : drive.getTlsMode();
		if (tlsMode == FtpTlsMode.NONE) {
			ftp = new FTPClient();
		} else {
			ftp = new FTPSClient(tlsMode == FtpTlsMode.IMPLICIT);
		}
		ftp.setConnectTimeout(10000);
		ftp.connect(drive.getHost(), drive.getPort() > 0 ? drive.getPort() : (tlsMode == FtpTlsMode.IMPLICIT ? 990 : 21));
		if (!ftp.login(drive.getUsername(), drive.getPassword())) {
			throw new IOException("ftp-login-failed");
		}
		if (tlsMode != FtpTlsMode.NONE) {
			FTPSClient ftps = (FTPSClient) ftp;
			ftps.execPBSZ(0);
			ftps.execPROT("P");
		}
		if (drive.isPassiveMode()) {
			ftp.enterLocalPassiveMode();
		} else {
			ftp.enterLocalActiveMode();
		}
		ftp.setFileType(FTP.BINARY_FILE_TYPE);
		ftpRoot = FtpPaths.root(ftp.printWorkingDirectory());
	}

	@Override
	public void mkdirs(String path) throws IOException {
		String normalized = normalize(path);
		if (isRoot(normalized)) {
			return;
		}
		String original = ftp.printWorkingDirectory();
		try {
			String current = ftpRoot;
			String relative = "/".equals(ftpRoot) ? normalized : normalized.substring(ftpRoot.length());
			for (String part : relative.split("/")) {
				if (StringUtils.isEmptyOrNull(part)) {
					continue;
				}
				current = "/".equals(current) ? "/" + part : current + "/" + part;
				if (changeDirectory(current)) {
					continue;
				}
				if (!ftp.makeDirectory(current) && !changeDirectory(current)) {
					throw new IOException("ftp-mkdir-failed:" + current + ":" + reply());
				}
			}
		} finally {
			restoreDirectory(original);
		}
	}

	@Override
	public void put(String path, InputStream in) throws IOException {
		String normalized = normalize(path);
		int slash = normalized.lastIndexOf('/');
		if (slash > 0) {
			mkdirs(normalized.substring(0, slash));
		}
		if (!ftp.storeFile(normalized, in)) {
			throw new IOException("ftp-store-failed:" + reply());
		}
	}

	@Override
	public void get(String path, OutputStream out) throws IOException {
		if (!ftp.retrieveFile(normalize(path), out)) {
			throw new IOException("ftp-retrieve-failed:" + reply());
		}
	}

	@Override
	public void delete(String path) throws IOException {
		ftp.deleteFile(normalize(path));
	}

	@Override
	public boolean exists(String path) throws IOException {
		String normalized = normalize(path);
		if (isRoot(normalized)) {
			return true;
		}
		if (isDirectory(normalized)) {
			return true;
		}
		FTPFile file = ftp.mlistFile(normalized);
		if (file != null) {
			return true;
		}
		return listedInParent(normalized);
	}

	@Override
	public boolean isDirectory(String path) throws IOException {
		String normalized = normalize(path);
		if (isRoot(normalized)) {
			return true;
		}
		String original = ftp.printWorkingDirectory();
		boolean changed = changeDirectory(normalized);
		restoreDirectory(original);
		return changed;
	}

	@Override
	public void close() {
		if (ftp == null) {
			return;
		}
		try {
			if (ftp.isConnected()) {
				ftp.logout();
				ftp.disconnect();
			}
		} catch (IOException ignored) {
		}
		ftpRoot = "/";
	}

	private boolean listedInParent(String normalized) throws IOException {
		int slash = normalized.lastIndexOf('/');
		String parent = slash <= 0 ? "/" : normalized.substring(0, slash);
		String name = normalized.substring(slash + 1);
		FTPFile[] files = ftp.listFiles(parent);
		if (files == null) {
			return false;
		}
		for (FTPFile entry : files) {
			if (entry != null && name.equals(entry.getName())) {
				return true;
			}
		}
		return false;
	}

	private boolean changeDirectory(String path) throws IOException {
		return ftp.changeWorkingDirectory(path);
	}

	private void restoreDirectory(String path) throws IOException {
		if (!StringUtils.isEmptyOrNull(path)) {
			ftp.changeWorkingDirectory(path);
		}
	}

	private String reply() {
		String reply = ftp.getReplyString();
		return reply == null ? "" : reply.trim();
	}

	private boolean isRoot(String path) {
		return ftpRoot.equals(path);
	}

	private String normalize(String path) throws IOException {
		return FtpPaths.resolve(ftpRoot, path);
	}
}
