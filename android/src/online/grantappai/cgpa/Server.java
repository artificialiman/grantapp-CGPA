package online.grantappai.cgpa;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URLDecoder;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * Answers the web page's requests from the files inside the app. No Android classes here, so the same code is run by
 * android/test/Desk.java on a computer.
 *
 *  - Every screen, lesson, question bank and 3D model comes from the app. The network is not asked first, so a slow line never delays them.
 *  - My record, submissions, mastery and the upload screen need the database: server first, then the last copy seen, then /offline.
 *  - The deadline feed is answered from the phone and refreshed behind, for next time.
 *  - /api, and anything this app does not hold, goes to the network as on the website (a null answer here).
 * The rules follow src/service-worker.ts. Change the two together.
 */
public final class Server {
	public static final String HOST = "grantapp-cgpa.vercel.app";
	public static final String ORIGIN = "https://" + HOST;
	private static final int WAIT = 8000;
	private static final String SCREENS = "^/(dashboard|deadlines|lessons|essays|settings|analytics|offline|cgpa-calculator|cgpa-converter|whatsapp-groups|signup|login|onboarding|faculties)(/.*)?$";

	public interface Host {
		/** A file inside the app, or an IOException when there is none. */
		InputStream asset(String path) throws IOException;
		String cookies(String url);
		void keepCookie(String url, String cookie);
		boolean online();
		/** Where copies of server answers are kept. */
		File store();
	}

	public static final class Reply {
		public final int status;
		public final String mime, cache;
		public final InputStream body;
		Reply(int status, String mime, String cache, InputStream body) {
			this.status = status;
			this.mime = mime;
			this.cache = cache;
			this.body = body;
		}
	}

	private final Host host;
	private final String origin;
	private final Set<String> refreshed = new HashSet<String>();

	public Server(Host host) { this(host, ORIGIN); }
	Server(Host host, String origin) { this.host = host; this.origin = origin; }

	/** @param page true when the whole window is going to this address. Null means: let the network answer. */
	public Reply answer(String method, String address, boolean page) {
		if (!"GET".equals(method) || !(address.startsWith(origin + "/") || address.equals(origin))) return null;
		String path, query;
		try {
			URL u = new URL(address);
			path = URLDecoder.decode(u.getPath().replace("+", "%2B"), "UTF-8");
			query = u.getQuery() == null ? "" : u.getQuery();
		} catch (Exception e) {
			return null;
		}
		if (path.isEmpty()) path = "/";
		if (path.contains("..") || path.indexOf('\0') >= 0) return text(404, "text/plain", "Not found");
		if (path.startsWith("/api/") || path.equals("/admin") || path.startsWith("/admin/") || path.startsWith("/android/")) return null;
		if (path.endsWith("/__data.json")) return data(path.substring(0, path.length() - "/__data.json".length()), query);
		if (path.startsWith("/feeds/")) return feed(path);
		if (path.equals("/explore") || path.equals("/explore/")) path = "/explore/index.html";
		try {
			return new Reply(200, mime(path), path.startsWith("/_app/immutable/") ? "max-age=31536000, immutable" : "no-cache", host.asset("www" + path));
		} catch (IOException none) {
			/* not a file of this app */
		}
		if (!page) return null;
		try {
			return new Reply(200, "text/html", "no-store", host.asset("www/offline.html"));
		} catch (IOException broken) {
			return text(500, "text/html", "<h1>The app is damaged</h1><p>Uninstall Grant App CGPA and install it again.</p>");
		}
	}

	static boolean isScreen(String path) { return path.matches(SCREENS) && !path.endsWith("/mastery"); }

	// ---- page data ----------------------------------------------------------------------------

	private Reply data(String page, String query) {
		if (page.isEmpty()) return redirect("/signup".equals(start()) ? "/signup" : "/dashboard");
		if (isScreen(page)) return guest(query);
		File copy = new File(host.store(), "data-" + name(page));
		if (host.online()) {
			try {
				Got got = get(page + "/__data.json");
				if (got.status < 500) {
					if (got.status == 200 && got.starts("{\"type\":\"data\"")) write(copy, got.body);
					return new Reply(got.status, "application/json", "no-store", new ByteArrayInputStream(got.body));
				}
			} catch (IOException noAnswer) {
				/* the last copy, below */
			}
		}
		try {
			return new Reply(200, "application/json", "no-store", new FileInputStream(copy));
		} catch (IOException never) {
			return redirect("/offline");
		}
	}

	/** What the server would send with no session: one entry for the layout, one for the page. */
	private Reply guest(String query) {
		int at = query.indexOf("x-sveltekit-invalidated=");
		boolean skip = at >= 0 && query.startsWith("0", at + 24);
		try {
			if (!skip) return new Reply(200, "application/json", "no-store", host.asset("www/guest.json"));
		} catch (IOException e) {
			return text(500, "application/json", "{}");
		}
		return text(200, "application/json", "{\"type\":\"data\",\"nodes\":[{\"type\":\"skip\"},null]}");
	}

	private static Reply redirect(String to) { return text(200, "application/json", "{\"type\":\"redirect\",\"location\":\"" + to + "\"}"); }

	/** A phone that has chosen a department opens on it. A new one starts at sign-up. */
	public String start() {
		String c = host.cookies(origin + "/");
		return c != null && c.matches("(^|.*;\\s*)demo_programme=[^;]+.*") ? "/dashboard" : "/signup";
	}

	/** Sign-out: copies of signed-in pages go, so a shared phone does not keep them. */
	public void forget() {
		File[] all = host.store().listFiles();
		if (all != null) for (File f : all) if (f.getName().startsWith("data-")) f.delete();
	}

	// ---- deadlines ----------------------------------------------------------------------------

	private Reply feed(final String path) {
		final File copy = new File(host.store(), "feed-" + name(path));
		boolean first;
		synchronized (refreshed) { first = host.online() && refreshed.add(path); }
		if (first) {
			Thread t = new Thread() {
				@Override public void run() {
					try {
						Got got = get(path);
						// Only the format this version can read. Anything else would empty the screen.
						if (got.status == 200 && (path.endsWith(".json") ? got.head().matches("(?s)\\s*\\{.*\"v\"\\s*:\\s*1\\b.*") : got.starts("BEGIN:VCALENDAR"))) write(copy, got.body);
					} catch (IOException later) {
						synchronized (refreshed) { refreshed.remove(path); }
					}
				}
			};
			t.setDaemon(true);
			t.start();
		}
		try {
			return new Reply(200, mime(path), "no-cache", new FileInputStream(copy));
		} catch (IOException notYet) {
			/* the copy that came with the app */
		}
		try {
			return new Reply(200, mime(path), "no-cache", host.asset("www" + path));
		} catch (IOException none) {
			return null;
		}
	}

	/** Copies kept by an older version may be older than the files of this one. */
	public void newVersion() {
		File[] all = host.store().listFiles();
		if (all != null) for (File f : all) f.delete();
	}

	// ---- network and files --------------------------------------------------------------------

	static final class Got {
		int status;
		byte[] body;
		String head() {
			try {
				return new String(body, 0, Math.min(body.length, 400), "UTF-8");
			} catch (IOException e) {
				return "";
			}
		}
		boolean starts(String s) { return head().startsWith(s); }
	}

	/** At most WAIT for the whole answer, so a dead line cannot hold a screen. */
	Got get(String path) throws IOException {
		long end = System.currentTimeMillis() + WAIT;
		HttpURLConnection c = (HttpURLConnection) new URL(origin + path).openConnection();
		try {
			c.setConnectTimeout(WAIT);
			c.setReadTimeout(WAIT);
			c.setInstanceFollowRedirects(false);
			c.setUseCaches(false);
			String cookies = host.cookies(origin + path);
			if (cookies != null) c.setRequestProperty("Cookie", cookies);
			Got got = new Got();
			got.status = c.getResponseCode();
			for (Map.Entry<String, List<String>> h : c.getHeaderFields().entrySet())
				if ("set-cookie".equalsIgnoreCase(h.getKey())) for (String v : h.getValue()) host.keepCookie(origin + path, v);
			InputStream in = got.status >= 400 ? c.getErrorStream() : c.getInputStream();
			ByteArrayOutputStream out = new ByteArrayOutputStream();
			if (in != null) {
				byte[] b = new byte[16384];
				for (int n; (n = in.read(b)) > 0; ) {
					out.write(b, 0, n);
					if (System.currentTimeMillis() > end) throw new IOException("too slow");
				}
			}
			got.body = out.toByteArray();
			return got;
		} finally {
			c.disconnect();
		}
	}

	private static String name(String path) { return path.replaceAll("[^A-Za-z0-9.]+", "_"); }

	/** Written beside and moved into place, so a phone that dies half-way keeps the old copy. */
	private static void write(File to, byte[] body) {
		File part = new File(to.getPath() + "." + Thread.currentThread().getId() + ".part");
		try {
			FileOutputStream out = new FileOutputStream(part);
			try { out.write(body); } finally { out.close(); }
			if (!part.renameTo(to)) part.delete();
		} catch (IOException full) {
			part.delete();
		}
	}

	private static Reply text(int status, String mime, String s) {
		try {
			return new Reply(status, mime, "no-store", new ByteArrayInputStream(s.getBytes("UTF-8")));
		} catch (IOException e) {
			throw new IllegalStateException(e);
		}
	}

	static String mime(String path) {
		String x = path.substring(path.lastIndexOf('.') + 1);
		if (x.equals("html")) return "text/html";
		if (x.equals("js")) return "text/javascript";
		if (x.equals("css")) return "text/css";
		if (x.equals("json")) return "application/json";
		if (x.equals("webmanifest")) return "application/manifest+json";
		if (x.equals("woff2")) return "font/woff2";
		if (x.equals("webp") || x.equals("png")) return "image/" + x;
		if (x.equals("svg")) return "image/svg+xml";
		if (x.equals("txt")) return "text/plain";
		if (x.equals("ics")) return "text/calendar";
		return "application/octet-stream";
	}
}
