package online.grantappai.cgpa;

import android.content.ContentProvider;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.database.Cursor;
import android.database.MatrixCursor;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.OpenableColumns;
import java.io.File;
import java.io.FileNotFoundException;
import java.io.FileOutputStream;
import java.io.IOException;

/** Hands one file at a time to WhatsApp or the calendar. Only files put in the share folder, and only to the app the student picked. */
public class Files extends ContentProvider {
	private static File folder(Context c) { return new File(c.getCacheDir(), "share"); }
	static String safe(String name) {
		String s = name.replaceAll("[^A-Za-z0-9._ -]", "-").replaceAll("^[. ]+", "");
		return s.isEmpty() ? "file" : s;
	}

	static Uri put(Context c, String name, byte[] bytes) throws IOException {
		File dir = folder(c);
		dir.mkdirs();
		File[] old = dir.listFiles();
		if (old != null) for (File f : old) if (System.currentTimeMillis() - f.lastModified() > 3600000L) f.delete();
		FileOutputStream out = new FileOutputStream(new File(dir, safe(name)));
		try { out.write(bytes); } finally { out.close(); }
		return new Uri.Builder().scheme("content").authority(c.getPackageName() + ".files").appendPath(safe(name)).build();
	}

	private File file(Uri u) throws FileNotFoundException {
		File f = new File(folder(getContext()), safe(String.valueOf(u.getLastPathSegment())));
		if (!f.isFile()) throw new FileNotFoundException();
		return f;
	}

	@Override public ParcelFileDescriptor openFile(Uri u, String mode) throws FileNotFoundException { return ParcelFileDescriptor.open(file(u), ParcelFileDescriptor.MODE_READ_ONLY); }
	@Override public String getType(Uri u) { return Server.mime(String.valueOf(u.getLastPathSegment())); }
	@Override public Cursor query(Uri u, String[] want, String s, String[] a, String o) {
		if (want == null) want = new String[] { OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE };
		MatrixCursor c = new MatrixCursor(want, 1);
		try {
			File f = file(u);
			Object[] row = new Object[want.length];
			for (int i = 0; i < want.length; i++) row[i] = OpenableColumns.DISPLAY_NAME.equals(want[i]) ? f.getName() : OpenableColumns.SIZE.equals(want[i]) ? (Object) f.length() : null;
			c.addRow(row);
		} catch (FileNotFoundException gone) {
			/* an empty answer */
		}
		return c;
	}
	@Override public boolean onCreate() { return true; }
	@Override public Uri insert(Uri u, ContentValues v) { return null; }
	@Override public int delete(Uri u, String s, String[] a) { return 0; }
	@Override public int update(Uri u, ContentValues v, String s, String[] a) { return 0; }
}
