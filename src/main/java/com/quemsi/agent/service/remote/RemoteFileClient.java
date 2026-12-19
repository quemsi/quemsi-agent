package com.quemsi.agent.service.remote;

import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;

public interface RemoteFileClient extends AutoCloseable {
	void connect() throws IOException;

	void mkdirs(String path) throws IOException;

	void put(String path, InputStream in) throws IOException;

	void get(String path, OutputStream out) throws IOException;

	void delete(String path) throws IOException;

	boolean exists(String path) throws IOException;

	boolean isDirectory(String path) throws IOException;

	@Override
	void close();
}
