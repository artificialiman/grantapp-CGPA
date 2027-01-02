package online.grantappai.cgpa;

import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpHandler;
import com.sun.net.httpserver.HttpServer;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.IOException;
import java.io.InputStream;
import java.net.InetSocketAddress;
import java.util.concurrent.Executors;
import java.util.zip.ZipEntry;
import java.util.zip.ZipFile;

/** Runs the app's own Server over the files of a finished APK, so a desktop browser can stand in for the phone. Arguments: APK, port. */
public final class Desk {
	static volatile String cookie = "";
	static volatile boolean online = false;
	/** What a made-up website answers, when online. */
	static volatile String live = "";

	public static void main(String[] a) throws Exception {
		final ZipFile apk = new ZipFile(a[0]);
		final String origin = "http://localhost:" + a[1];
		final File store = java.nio.file.Files.createTempDirectory("kept").toFile();
		final Server server = new Server(new Server.Host() {
			public InputStream asset(String p) throws IOException {
				ZipEntry e = apk.getEntry("assets/" + p);
				if (e == null || e.isDirectory()) throw new IOException(p);
				return apk.getInputStream(e);
			}
			public String cookies(String url) { return cookie; }
			public void keepCookie(String url, String c) {}
			public boolean online() { return online; }
			public File store() { return store; }
		}, origin);
		HttpServer http = HttpServer.create(new InetSocketAddress("localhost", Integer.parseInt(a[1])), 0);
		http.setExecutor(Executors.newCachedThreadPool());
		http.createContext("/", new HttpHandler() {
			public void handle(HttpExchange x) throws IOException {
				String at = x.getRequestURI().toString(), mode = x.getRequestHeaders().getFirst("Sec-Fetch-Dest");
				if (at.startsWith("/__desk/")) { // the test's own switches
					String[] s = at.substring(8).split("=", 2);
					if (s[0].equals("online")) online = s[1].equals("1");
					if (s[0].equals("cookie")) cookie = java.net.URLDecoder.decode(s[1], "UTF-8");
					if (s[0].equals("live")) live = java.net.URLDecoder.decode(s[1], "UTF-8");
					if (s[0].equals("forget")) server.forget();
					send(x, 200, "text/plain", server.start().getBytes());
					return;
				}
				Server.Reply r = mode == null ? null : server.answer(x.getRequestMethod(), origin + at, "document".equals(mode));
				if (r != null) { send(x, r.status, r.mime, all(r.body)); return; }
				// what the phone would send to the network; Server's own calls arrive here too, with no browser headers
				if (!online || live.isEmpty()) { x.close(); return; }
				send(x, 200, "application/json", live.getBytes("UTF-8"));
			}
		});
		http.start();
		System.out.println("ready");
	}
	static byte[] all(InputStream in) throws IOException {
		ByteArrayOutputStream o = new ByteArrayOutputStream();
		byte[] b = new byte[16384];
		for (int n; (n = in.read(b)) > 0; ) o.write(b, 0, n);
		in.close();
		return o.toByteArray();
	}
	static void send(HttpExchange x, int status, String mime, byte[] body) throws IOException {
		x.getResponseHeaders().set("Content-Type", mime);
		x.sendResponseHeaders(status, body.length == 0 ? -1 : body.length);
		if (body.length > 0) x.getResponseBody().write(body);
		x.close();
	}
}
