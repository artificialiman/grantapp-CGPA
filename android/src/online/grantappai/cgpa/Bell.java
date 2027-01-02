package online.grantappai.cgpa;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import java.util.HashSet;
import java.util.Set;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * Deadline reminders with the app closed and no network. The page works out which reminders fall on which day
 * (android/js/native.js, with the website's own rules) and leaves the list here. One alarm is set for the next one.
 */
public class Bell extends BroadcastReceiver {
	private static final String CHANNEL = "deadlines";
	private static final long LATE = 2 * 86400000L;

	static SharedPreferences store(Context c) { return c.getSharedPreferences("bell", Context.MODE_PRIVATE); }

	/** The alarm rang, the phone restarted or the app was updated: show what is due and set the next alarm. */
	@Override public void onReceive(Context c, Intent i) { ring(c); }

	static void plan(Context c, String list) {
		try {
			new JSONArray(list);
		} catch (JSONException bad) {
			return;
		}
		store(c).edit().putString("plan", list).apply();
		ring(c);
	}

	private static synchronized void ring(Context c) {
		long now = System.currentTimeMillis(), next = Long.MAX_VALUE;
		try {
			JSONArray all = new JSONArray(store(c).getString("plan", "[]"));
			for (int k = 0; k < all.length(); k++) {
				JSONObject r = all.getJSONObject(k);
				long at = r.getLong("at");
				if (at > now) next = Math.min(next, at);
				else if (now - at < LATE) show(c, r.getString("key"), r.getString("title"), r.getString("body"), r.getString("url"));
			}
		} catch (JSONException bad) {
			return;
		}
		AlarmManager alarms = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
		PendingIntent me = PendingIntent.getBroadcast(c, 1, new Intent(c, Bell.class), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
		if (next == Long.MAX_VALUE) alarms.cancel(me);
		else alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, next, me);
	}

	/** Each reminder once, whether the alarm or the open app gets to it first. */
	static synchronized void show(Context c, String key, String title, String body, String url) {
		Set<String> shown = new HashSet<String>(store(c).getStringSet("shown", new HashSet<String>()));
		if (shown.contains(key) || !allowed(c)) return;
		NotificationManager m = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
		Notification.Builder b = new Notification.Builder(c);
		if (Build.VERSION.SDK_INT >= 26) {
			try { // newer than the library this is compiled with
				Class<?> ch = Class.forName("android.app.NotificationChannel");
				Object channel = ch.getConstructor(String.class, CharSequence.class, int.class).newInstance(CHANNEL, c.getString(R.string.channel), 3);
				NotificationManager.class.getMethod("createNotificationChannel", ch).invoke(m, channel);
				Notification.Builder.class.getMethod("setChannelId", String.class).invoke(b, CHANNEL);
			} catch (Exception e) {
				return;
			}
		}
		Intent open = new Intent(c, Main.class).putExtra("path", url).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
		b.setSmallIcon(R.drawable.bell).setColor(0xff0d142e).setContentTitle(title).setContentText(body).setAutoCancel(true)
			.setStyle(new Notification.BigTextStyle().bigText(body))
			.setContentIntent(PendingIntent.getActivity(c, key.hashCode(), open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
		m.notify(key, 1, b.build());
		if (shown.size() > 400) shown.clear();
		shown.add(key);
		store(c).edit().putStringSet("shown", shown).apply();
	}

	static boolean allowed(Context c) {
		try {
			return (Boolean) NotificationManager.class.getMethod("areNotificationsEnabled").invoke(c.getSystemService(Context.NOTIFICATION_SERVICE));
		} catch (Exception e) {
			return true;
		}
	}
}
