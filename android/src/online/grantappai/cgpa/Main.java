package online.grantappai.cgpa;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.ActivityNotFoundException;
import android.content.BroadcastReceiver;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.ContentValues;
import android.content.Context;
import android.content.DialogInterface;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.content.res.Configuration;
import android.graphics.Color;
import android.net.ConnectivityManager;
import android.net.NetworkInfo;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.util.Base64;
import android.view.Gravity;
import android.view.View;
import android.view.Window;
import android.webkit.CookieManager;
import android.webkit.JavascriptInterface;
import android.webkit.JsResult;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.widget.Toast;
import java.io.File;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.HashMap;
import java.util.Map;
import org.json.JSONObject;

/** One window holding the web app. What the page asks for is answered by Server, from the files inside this app. */
public class Main extends Activity {
	private static final String GROUP = "https://chat.whatsapp.com/EGSE3SrFC0w3OuVZ7zJXeU";
	private static final int ASK_NOTIFY = 1, ASK_PLACE = 2;
	/** Longest wait for the first screen. Nothing is downloaded for it, so past this something is wrong and the student is told. */
	private static final long START = 25000;

	private final Handler main = new Handler(Looper.getMainLooper());
	private FrameLayout root;
	private WebView web;
	private View trouble;
	private Server server;
	private boolean started, listening;
	private volatile boolean online;
	private long gone;
	private byte[] waiting; // a file whose place the student is choosing

	@Override protected void onCreate(Bundle state) {
		super.onCreate(state);
		server = new Server(new Phone());
		online = isOnline();
		SharedPreferences p = getSharedPreferences("app", MODE_PRIVATE);
		if (p.getInt("version", 0) != version()) {
			server.newVersion();
			p.edit().putInt("version", version()).apply();
		}
		root = new FrameLayout(this);
		setContentView(root);
		bars(dark() ? "#0b1230" : "#faf6ec", dark());
		if (!open(state)) return;
		registerReceiver(line, new IntentFilter(ConnectivityManager.CONNECTIVITY_ACTION));
		listening = true;
	}

	/** Makes the web view and opens the first page. False when this phone has no working web view. */
	private boolean open(Bundle state) {
		try {
			web = new WebView(this);
		} catch (RuntimeException none) { // the phone's web view is missing, or is being updated at this moment
			trouble("Android System WebView is missing or being updated.");
			return false;
		}
		WebSettings s = web.getSettings();
		s.setJavaScriptEnabled(true);
		s.setDomStorageEnabled(true);
		s.setDatabaseEnabled(true);
		s.setAllowFileAccess(false);
		s.setAllowContentAccess(false);
		s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
		s.setSupportMultipleWindows(false);
		web.setOverScrollMode(View.OVER_SCROLL_NEVER);
		web.setBackgroundColor(dark() ? 0xff0b1230 : 0xfffaf6ec);
		web.addJavascriptInterface(new Bridge(), "GrantPhone");
		web.setWebViewClient(new Pages());
		web.setWebChromeClient(new Dialogs());
		web.setNetworkAvailable(online);
		root.addView(web, 0, new FrameLayout.LayoutParams(-1, -1));
		started = false;
		main.removeCallbacks(late);
		main.postDelayed(late, START);
		if (state == null || web.restoreState(state) == null) go(asked(getIntent()));
		return true;
	}

	private void go(String path) { web.loadUrl(Server.ORIGIN + (path == null ? server.start() : path)); }
	/** The screen a tapped reminder leads to. Only a path of this app, never another address. */
	private static String asked(Intent i) {
		String p = i == null ? null : i.getStringExtra("path");
		return p != null && p.matches("/[a-z][a-z0-9/#._-]*") ? p : null;
	}

	@Override protected void onNewIntent(Intent i) {
		super.onNewIntent(i);
		setIntent(i);
		if (asked(i) != null && web != null) go(asked(i));
	}
	@Override protected void onSaveInstanceState(Bundle b) {
		super.onSaveInstanceState(b);
		if (web != null) web.saveState(b);
	}
	@Override protected void onPause() {
		super.onPause();
		if (web != null) web.onPause();
		CookieManager.getInstance().flush(); // the chosen department is a cookie: it must outlive a killed app
	}
	@Override protected void onResume() {
		super.onResume();
		if (web != null) web.onResume();
	}
	@Override protected void onDestroy() {
		main.removeCallbacksAndMessages(null);
		if (listening) unregisterReceiver(line);
		if (web != null) {
			root.removeView(web);
			web.destroy();
			web = null;
		}
		super.onDestroy();
	}

	/** Back goes one screen back, then out. Home and sign-up are where the way back ends. */
	@Override public void onBackPressed() {
		String at = web == null || web.getUrl() == null ? "" : String.valueOf(Uri.parse(web.getUrl()).getPath());
		if (trouble == null && web != null && !at.equals("/dashboard") && !at.equals("/signup")) {
			if (web.canGoBack()) { web.goBack(); return; }
			if (!at.isEmpty()) { go("/dashboard"); return; }
		}
		moveTaskToBack(true);
	}

	// ---- network ------------------------------------------------------------------------------

	private final BroadcastReceiver line = new BroadcastReceiver() {
		@Override public void onReceive(Context c, Intent i) {
			online = isOnline();
			if (web != null) web.setNetworkAvailable(online);
		}
	};
	private boolean isOnline() {
		NetworkInfo n = ((ConnectivityManager) getSystemService(CONNECTIVITY_SERVICE)).getActiveNetworkInfo();
		return n != null && n.isConnected();
	}

	private final class Phone implements Server.Host {
		@Override public InputStream asset(String path) throws IOException { return getAssets().open(path); }
		@Override public String cookies(String url) { return CookieManager.getInstance().getCookie(url); }
		@Override public void keepCookie(String url, String cookie) { CookieManager.getInstance().setCookie(url, cookie); }
		@Override public boolean online() { return online; }
		@Override public File store() {
			File f = new File(getFilesDir(), "kept");
			f.mkdirs();
			return f;
		}
	}

	private final class Pages extends WebViewClient {
		@Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
			Server.Reply a = server.answer(r.getMethod(), r.getUrl().toString(), r.isForMainFrame());
			if (a == null) return null;
			Map<String, String> h = new HashMap<String, String>();
			h.put("Cache-Control", a.cache);
			boolean words = a.mime.startsWith("text/") || a.mime.contains("json");
			return new WebResourceResponse(a.mime, words ? "utf-8" : null, a.status, a.status == 200 ? "OK" : "Error", h, a.body);
		}
		/** Only this app's own pages open in this window. Everything else goes to the phone's browser, WhatsApp or mail. */
		@Override public boolean shouldOverrideUrlLoading(WebView v, String url) {
			if (url.startsWith(Server.ORIGIN + "/")) return false;
			outside(url);
			return true;
		}
		/** The page's process was stopped, often for lack of memory. Without this the whole app would close. (Android 8 and later) */
		public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
			if (v != web) return true;
			long now = System.currentTimeMillis();
			String at = now - gone < 60000 ? null : v.getUrl(); // twice in a minute: that page is too much for this phone, so home instead
			gone = now;
			root.removeView(v);
			v.destroy();
			web = null;
			setIntent(new Intent().putExtra("path", at == null ? null : Uri.parse(at).getPath()));
			open(null);
			return true;
		}
	}

	private void outside(String url) {
		Uri u = Uri.parse(url);
		String scheme = String.valueOf(u.getScheme());
		if (!scheme.matches("https?|mailto|tel|whatsapp|market")) return;
		try {
			startActivity(new Intent(Intent.ACTION_VIEW, u).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
		} catch (ActivityNotFoundException none) {
			copy(url);
			say("No app on this phone opens this link. The link was copied.");
		}
	}

	private final class Dialogs extends WebChromeClient {
		private boolean ask(String text, int yes, final JsResult r) {
			if (isFinishing()) { r.cancel(); return true; }
			new AlertDialog.Builder(Main.this).setMessage(text)
				.setPositiveButton(yes, new DialogInterface.OnClickListener() { @Override public void onClick(DialogInterface d, int w) { r.confirm(); } })
				.setNegativeButton(android.R.string.cancel, new DialogInterface.OnClickListener() { @Override public void onClick(DialogInterface d, int w) { r.cancel(); } })
				.setOnCancelListener(new DialogInterface.OnCancelListener() { @Override public void onCancel(DialogInterface d) { r.cancel(); } })
				.show();
			return true;
		}
		@Override public boolean onJsConfirm(WebView v, String u, String m, JsResult r) { return ask(m, android.R.string.ok, r); }
		@Override public boolean onJsBeforeUnload(WebView v, String u, String m, JsResult r) { return ask("Leave this test? Your answers so far are not kept.", R.string.leave, r); }
	}

	// ---- when the first screen does not come ------------------------------------------------------

	private final Runnable late = new Runnable() {
		@Override public void run() { if (!started) trouble("The first screen did not open."); }
	};

	private void trouble(String why) {
		if (trouble != null) return;
		LinearLayout box = new LinearLayout(this);
		box.setOrientation(LinearLayout.VERTICAL);
		box.setGravity(Gravity.CENTER);
		int pad = (int) (28 * getResources().getDisplayMetrics().density);
		box.setPadding(pad, pad, pad, pad);
		box.setBackgroundColor(dark() ? 0xff0b1230 : 0xfffaf6ec);
		box.setClickable(true);
		TextView t = new TextView(this);
		t.setTextSize(18);
		t.setTextColor(dark() ? 0xfff7efe0 : 0xff141b38);
		t.setText("Grant App CGPA did not start.\n\n" + why + " On an older phone this is usually fixed by updating Android System WebView and Chrome in the Play Store.\n");
		box.addView(t);
		box.addView(button("Try again", new Runnable() { @Override public void run() { recreate(); } }));
		box.addView(button("Update WebView", new Runnable() { @Override public void run() { outside("https://play.google.com/store/apps/details?id=com.google.android.webview"); } }));
		box.addView(button("Tell us on WhatsApp", new Runnable() { @Override public void run() { outside(GROUP); } }));
		root.addView(trouble = box, new FrameLayout.LayoutParams(-1, -1));
	}
	private Button button(String words, final Runnable then) {
		Button b = new Button(this);
		b.setText(words);
		b.setAllCaps(false);
		b.setOnClickListener(new View.OnClickListener() { @Override public void onClick(View v) { then.run(); } });
		return b;
	}

	// ---- a newer version --------------------------------------------------------------------------

	/** Asks the website which version is newest. Only tells the student: nothing is downloaded without a yes. */
	private void lookForNewer() {
		if (!online) return;
		new Thread() {
			@Override public void run() {
				try {
					Server.Got got = server.get("/android/latest.json");
					if (got.status != 200) return;
					final JSONObject o = new JSONObject(new String(got.body, "UTF-8"));
					final int code = o.getInt("versionCode");
					final String url = o.optString("url");
					SharedPreferences p = getSharedPreferences("app", MODE_PRIVATE);
					if (code <= version() || !url.startsWith("https://")) return;
					if (p.getInt("later", 0) == code && System.currentTimeMillis() - p.getLong("laterAt", 0) < 3 * 86400000L) return;
					main.post(new Runnable() { @Override public void run() { offer(code, url, o); } });
				} catch (Exception noAnswer) {
					/* asked again next time the app opens */
				}
			}
		}.start();
	}
	private void offer(final int code, final String url, JSONObject o) {
		if (isFinishing() || isDestroyed()) return;
		String size = o.optString("size"), notes = o.optString("notes");
		new AlertDialog.Builder(this).setTitle("Version " + o.optString("version") + " is ready")
			.setMessage((notes.isEmpty() ? "New questions and lessons." : notes) + (size.isEmpty() ? "" : "\n\nDownload: " + size) + "\nYour results stay on this phone.")
			.setPositiveButton("Download", new DialogInterface.OnClickListener() { @Override public void onClick(DialogInterface d, int w) { outside(url); } })
			.setNegativeButton("Not now", new DialogInterface.OnClickListener() {
				@Override public void onClick(DialogInterface d, int w) { getSharedPreferences("app", MODE_PRIVATE).edit().putInt("later", code).putLong("laterAt", System.currentTimeMillis()).apply(); }
			}).show();
	}
	private int version() {
		try {
			return getPackageManager().getPackageInfo(getPackageName(), 0).versionCode;
		} catch (PackageManager.NameNotFoundException never) {
			return 0;
		}
	}

	// ---- what the page can ask of the phone (android/js/native.js) ------------------------------------

	private final class Bridge {
		@JavascriptInterface public void ready() {
			main.post(new Runnable() {
				@Override public void run() {
					if (started) return;
					started = true;
					main.removeCallbacks(late);
					if (trouble != null) { root.removeView(trouble); trouble = null; }
					lookForNewer();
				}
			});
		}
		@JavascriptInterface public void theme(final String colour, final boolean dark) {
			main.post(new Runnable() { @Override public void run() { bars(colour, dark); } });
		}
		@JavascriptInterface public void open(final String url) {
			main.post(new Runnable() { @Override public void run() { outside(url); } });
		}
		@JavascriptInterface public void forget() { server.forget(); }
		@JavascriptInterface public void copy(final String text) {
			main.post(new Runnable() { @Override public void run() { Main.this.copy(text); } });
		}
		/** Opens the phone's share sheet. Returns "" or what went wrong. */
		@JavascriptInterface public String share(String name, String mime, String base64, String text) {
			try {
				Intent i = new Intent(Intent.ACTION_SEND).setType(name.isEmpty() ? "text/plain" : mime);
				if (!text.isEmpty()) i.putExtra(Intent.EXTRA_TEXT, text);
				if (!name.isEmpty()) {
					Uri u = Files.put(Main.this, name, Base64.decode(base64, Base64.DEFAULT));
					i.putExtra(Intent.EXTRA_STREAM, u).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
					i.setClipData(ClipData.newRawUri(name, u));
				}
				startActivity(Intent.createChooser(i, null));
				return "";
			} catch (Exception e) {
				return String.valueOf(e.getMessage());
			}
		}
		@JavascriptInterface public void save(final String name, final String mime, final String base64) {
			main.post(new Runnable() { @Override public void run() { Main.this.save(Files.safe(name), mime, Base64.decode(base64, Base64.DEFAULT)); } });
		}
		@JavascriptInterface public boolean canNotify() { return Bell.allowed(Main.this); }
		@JavascriptInterface public void askNotify() { main.post(new Runnable() { @Override public void run() { Main.this.askNotify(); } }); }
		@JavascriptInterface public void notify(String key, String title, String body, String url) { Bell.show(Main.this, key, title, body, url); }
		@JavascriptInterface public void plan(String list) { Bell.plan(Main.this, list); }
	}

	private void copy(String text) { ((ClipboardManager) getSystemService(CLIPBOARD_SERVICE)).setPrimaryClip(ClipData.newPlainText("Grant App CGPA", text)); }
	private void say(String words) { Toast.makeText(this, words, Toast.LENGTH_LONG).show(); }

	/** A calendar file goes to the calendar. Any other file goes to Downloads, or where the student says on Android 9 and older. */
	private void save(String name, String mime, byte[] bytes) {
		if (mime.startsWith("text/calendar")) {
			try {
				startActivity(new Intent(Intent.ACTION_VIEW).setDataAndType(Files.put(this, name, bytes), "text/calendar").addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION));
				return;
			} catch (Exception noCalendar) {
				/* saved as a file, below */
			}
		}
		if (Build.VERSION.SDK_INT >= 29) {
			try {
				ContentValues v = new ContentValues();
				v.put("_display_name", name);
				v.put("mime_type", mime);
				Uri u = getContentResolver().insert(Uri.parse("content://media/external/downloads"), v);
				write(u, bytes);
				say("Saved in Downloads: " + name);
				return;
			} catch (Exception refused) {
				/* the student chooses a place, below */
			}
		}
		try {
			waiting = bytes;
			startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(mime).putExtra(Intent.EXTRA_TITLE, name), ASK_PLACE);
		} catch (ActivityNotFoundException none) {
			waiting = null;
			say("The file could not be saved on this phone.");
		}
	}
	private void write(Uri u, byte[] bytes) throws IOException {
		if (u == null) throw new IOException("no place");
		OutputStream out = getContentResolver().openOutputStream(u);
		if (out == null) throw new IOException("no place");
		try { out.write(bytes); } finally { out.close(); }
	}
	@Override protected void onActivityResult(int ask, int result, Intent data) {
		if (ask == ASK_PLACE) {
			byte[] bytes = waiting;
			waiting = null;
			if (result != RESULT_OK || data == null || bytes == null) { say("The file was not saved."); return; }
			try {
				write(data.getData(), bytes);
				say("Saved.");
			} catch (Exception e) {
				say("The file could not be saved: " + e.getMessage());
			}
		}
	}

	/** Android 13 and later ask the student. Once refused there, or on older phones, only the phone's settings can allow it. */
	private void askNotify() {
		SharedPreferences p = getSharedPreferences("app", MODE_PRIVATE);
		String perm = "android.permission.POST_NOTIFICATIONS";
		if (Bell.allowed(this)) { answerNotify(); return; }
		if (Build.VERSION.SDK_INT >= 33 && (!p.getBoolean("asked", false) || shouldShowRequestPermissionRationale(perm))) {
			p.edit().putBoolean("asked", true).apply();
			requestPermissions(new String[] { perm }, ASK_NOTIFY);
			return;
		}
		answerNotify();
		say("Allow notifications for Grant App CGPA here, then turn reminders on.");
		try {
			startActivity(new Intent("android.settings.APP_NOTIFICATION_SETTINGS").putExtra("android.provider.extra.APP_PACKAGE", getPackageName()).putExtra("app_package", getPackageName()).putExtra("app_uid", getApplicationInfo().uid));
		} catch (ActivityNotFoundException none) {
			/* the message above stands */
		}
	}
	@Override public void onRequestPermissionsResult(int ask, String[] what, int[] given) { if (ask == ASK_NOTIFY) answerNotify(); }
	private void answerNotify() { if (web != null) web.evaluateJavascript("window.__notifyAnswer&&window.__notifyAnswer()", null); }

	// ---- colours ----------------------------------------------------------------------------------

	private boolean dark() { return (getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES; }
	/** The bars above and below take the page's colour. */
	private void bars(String colour, boolean dark) {
		int c;
		try { c = Color.parseColor(colour); } catch (IllegalArgumentException bad) { return; }
		Window w = getWindow();
		w.setStatusBarColor(c);
		if (Build.VERSION.SDK_INT >= 26) w.setNavigationBarColor(c);
		if (web != null) web.setBackgroundColor(c);
		root.setBackgroundColor(c);
		w.getDecorView().setSystemUiVisibility(dark ? 0 : View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | (Build.VERSION.SDK_INT >= 26 ? 0x10 : 0));
	}
}
