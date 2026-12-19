package com.quemsi.agent.service.remote;

import java.io.IOException;
import java.util.ArrayDeque;
import java.util.Deque;

import com.quemsi.commons.util.StringUtils;

final class FtpPaths {
	private FtpPaths() {
	}

	static String root(String pwd) {
		String normalized = collapse(absolute(stripQuotes(pwd)));
		return StringUtils.isEmptyOrNull(normalized) ? "/" : normalized;
	}

	static String resolve(String ftpRoot, String path) throws IOException {
		String root = root(ftpRoot);
		String raw = StringUtils.isEmptyOrNull(path) ? "/" : path.replace('\\', '/').trim();
		String absoluteRaw = absolute(raw);
		String resolved;
		if (raw.startsWith("/") && underRoot(absoluteRaw, root)) {
			resolved = collapse(absoluteRaw);
		} else {
			String relative = raw.startsWith("/") ? raw.substring(1) : raw;
			resolved = collapse(join(root, relative));
		}
		if (!underRoot(resolved, root)) {
			throw new IOException("ftp-path-outside-root:" + path);
		}
		return resolved;
	}

	static boolean underRoot(String path, String root) {
		if ("/".equals(root)) {
			return path != null && path.startsWith("/");
		}
		return root.equals(path) || (path != null && path.startsWith(root + "/"));
	}

	private static String stripQuotes(String pwd) {
		if (pwd == null) {
			return "/";
		}
		String value = pwd.trim();
		if (value.length() >= 2 && value.startsWith("\"") && value.endsWith("\"")) {
			value = value.substring(1, value.length() - 1);
		}
		return value;
	}

	private static String absolute(String path) {
		if (StringUtils.isEmptyOrNull(path)) {
			return "/";
		}
		String normalized = path.replace('\\', '/');
		return normalized.startsWith("/") ? normalized : "/" + normalized;
	}

	private static String join(String root, String relative) {
		if (StringUtils.isEmptyOrNull(relative) || "/".equals(relative)) {
			return root;
		}
		if ("/".equals(root)) {
			return "/" + relative;
		}
		return root + "/" + relative;
	}

	private static String collapse(String absolutePath) {
		Deque<String> parts = new ArrayDeque<>();
		for (String part : absolutePath.split("/")) {
			if (part.isEmpty() || ".".equals(part)) {
				continue;
			}
			if ("..".equals(part)) {
				if (!parts.isEmpty()) {
					parts.removeLast();
				}
				continue;
			}
			parts.addLast(part);
		}
		if (parts.isEmpty()) {
			return "/";
		}
		return "/" + String.join("/", parts);
	}
}
