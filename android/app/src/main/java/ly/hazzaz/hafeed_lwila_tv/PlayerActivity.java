package ly.hazzaz.hafeed_lwila_tv;

import android.app.Activity;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.os.Bundle;
import android.view.KeyEvent;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.view.WindowManager;
import android.widget.Toast;

import androidx.media3.common.C;
import androidx.media3.common.MediaItem;
import androidx.media3.common.PlaybackException;
import androidx.media3.common.Player;
import androidx.media3.datasource.DefaultDataSource;
import androidx.media3.datasource.DefaultHttpDataSource;
import androidx.media3.exoplayer.DefaultRenderersFactory;
import androidx.media3.exoplayer.ExoPlayer;
import androidx.media3.exoplayer.source.DefaultMediaSourceFactory;
import androidx.media3.exoplayer.trackselection.DefaultTrackSelector;
import androidx.media3.exoplayer.upstream.DefaultLoadErrorHandlingPolicy;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.view.Gravity;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.content.res.ColorStateList;
import android.widget.TextView;
import androidx.media3.ui.DefaultTimeBar;
import androidx.media3.ui.PlayerView;

/* Full-screen movie player: plays MKV/MP4/HLS, and FFmpeg decodes every sound type (Dolby, DTS, TrueHD...) */
public class PlayerActivity extends Activity {
    private ExoPlayer player;
    private PlayerView view;
    private boolean done, finished = false;
    private int tries = 0;
    private final Handler h = new Handler(Looper.getMainLooper());
    private TextView note;
    private String url;
    private boolean wasPlaying = true;
    /* writes the position every 5 seconds, so it is never lost when the TV is switched off or another app opens */
    private final Runnable saver = new Runnable() {
        @Override public void run() {
            if (done || player == null) return;
            if (player.isPlaying()) keep(false);
            h.postDelayed(this, 5000);
        }
    };

    private void keep(boolean now) {
        if (player == null || url == null) return;
        long p = player.getCurrentPosition(), d = player.getDuration();
        if (p < 1000) return;
        SharedPreferences.Editor e = getSharedPreferences("hlpos", MODE_PRIVATE).edit()
                .putString("u", url).putInt("p", (int) p).putInt("d", d == C.TIME_UNSET ? 0 : (int) d).putLong("ts", System.currentTimeMillis());
        if (now) e.commit(); else e.apply();
    }

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        requestWindowFeature(Window.FEATURE_NO_TITLE);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_FULLSCREEN | WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        url = getIntent().getStringExtra("u");
        int pos = getIntent().getIntExtra("p", 0);
        SharedPreferences sp = getSharedPreferences("hlpos", MODE_PRIVATE);
        /* Android closed the app in the background and is opening this movie again: go on from the last saved place */
        if (b != null && url != null && url.equals(sp.getString("u", null))) pos = sp.getInt("p", pos);
        else sp.edit().clear().apply();

        view = new PlayerView(this);
        view.setBackgroundColor(Color.BLACK);
        view.setKeepScreenOn(true);
        FrameLayout root = new FrameLayout(this);
        root.addView(view, new FrameLayout.LayoutParams(-1, -1));
        note = new TextView(this);
        note.setTextColor(Color.WHITE);
        note.setTextSize(20);
        note.setBackgroundColor(0xCC000000);
        note.setPadding(40, 24, 40, 24);
        note.setGravity(Gravity.CENTER);
        note.setVisibility(View.GONE);
        FrameLayout.LayoutParams nl = new FrameLayout.LayoutParams(-2, -2, Gravity.CENTER);
        root.addView(note, nl);
        buildJump(root);
        setContentView(root);

        DefaultRenderersFactory rf = new DefaultRenderersFactory(this)
                .setExtensionRendererMode(DefaultRenderersFactory.EXTENSION_RENDERER_MODE_PREFER)
                .setEnableDecoderFallback(true);
        DefaultHttpDataSource.Factory http = new DefaultHttpDataSource.Factory()
                .setAllowCrossProtocolRedirects(true)
                .setConnectTimeoutMs(15000)
                .setReadTimeoutMs(20000)
                .setUserAgent("HafeedLwila/3 (Linux; Android) ExoPlayer");
        DefaultTrackSelector ts = new DefaultTrackSelector(this);
        ts.setParameters(ts.buildUponParameters().setPreferredAudioLanguage("ar").setPreferredTextLanguage("ar"));
        player = new ExoPlayer.Builder(this, rf)
                .setMediaSourceFactory(new DefaultMediaSourceFactory(new DefaultDataSource.Factory(this, http))
                        .setLoadErrorHandlingPolicy(new DefaultLoadErrorHandlingPolicy(8)))
                .setTrackSelector(ts)
                .setSeekBackIncrementMs(10000)
                .setSeekForwardIncrementMs(10000)
                .build();
        view.setPlayer(player);
        view.setShowNextButton(false);
        view.setShowPreviousButton(false);
        view.setShowSubtitleButton(true);
        view.setControllerShowTimeoutMs(4000);
        // the bar opens only when you press a button, and the remote's focus sits on the picture, not on the gear
        view.setControllerAutoShow(false);
        view.setFocusable(true);
        view.setDescendantFocusability(ViewGroup.FOCUS_BEFORE_DESCENDANTS);
        view.setControllerVisibilityListener((PlayerView.ControllerVisibilityListener) vis -> {
            if (vis != View.VISIBLE) view.requestFocus();
        });
        view.hideController();
        View tb = view.findViewById(androidx.media3.ui.R.id.exo_progress);
        if (tb instanceof DefaultTimeBar) ((DefaultTimeBar) tb).setKeyTimeIncrement(10000);

        player.addListener(new Player.Listener() {
            /* the net dropped: wait a bit and connect again on our own, from the same place */
            @Override
            public void onPlayerError(PlaybackException e) {
                if (done || stopped) return;
                tries++;
                if (tries > 12) {
                    note.setText("الفيلم ما اشتغلش — تأكد من النت واضغط رجوع وعاود");
                    note.setVisibility(View.VISIBLE);
                    return;
                }
                int[] waits = {2, 3, 5, 8, 10, 12, 15, 15, 20, 20, 25, 30};
                int w = waits[Math.min(tries - 1, waits.length - 1)];
                note.setText("النت ضعف — يعاود يتصل وحده… (محاولة " + tries + ")");
                note.setVisibility(View.VISIBLE);
                h.postDelayed(() -> {
                    if (done || stopped || player == null) return;
                    player.prepare();
                    player.setPlayWhenReady(true);
                }, w * 1000L);
            }
            @Override
            public void onPlaybackStateChanged(int state) {
                if (state == Player.STATE_ENDED) { finished = true; close(); }
                if (state == Player.STATE_READY) { note.setVisibility(View.GONE); }
            }
            @Override
            public void onIsPlayingChanged(boolean playing) {
                if (playing) { tries = 0; note.setVisibility(View.GONE); } else if (!done && !stopped) keep(false);
            }
        });
        if (url != null) {
            player.setMediaItem(MediaItem.fromUri(url), (long) pos);
            player.setPlayWhenReady(true);
            player.prepare();
        }
        h.postDelayed(saver, 5000);
        view.requestFocus();
    }

    /* open the bar with the focus on play/pause (never left sitting on the gear) */
    private void showBar(boolean focusPlay) {
        boolean wasOpen = view.isControllerFullyVisible();
        view.showController();
        if (focusPlay || !wasOpen) {
            View pp = view.findViewById(androidx.media3.ui.R.id.exo_play_pause);
            if (pp != null) pp.requestFocus();
        }
    }

    /* ---------- moving inside the movie ----------
       one press = 10 seconds. Keeping the button down moves by time: slow at first, then faster and faster.
       The film itself jumps once, when the button is released, so the picture and the net are not loaded on every step. */
    private LinearLayout jBox;
    private TextView jText;
    private ProgressBar jProg;
    private int jDir = 0, jKey = 0;
    private long jTo, jStart, jLast, jUp;
    private final Runnable jDone = this::commitJump;

    private void buildJump(FrameLayout root) {
        float dp = getResources().getDisplayMetrics().density;
        jBox = new LinearLayout(this);
        jBox.setOrientation(LinearLayout.VERTICAL);
        jBox.setBackgroundColor(0xB3000000);
        jBox.setPadding((int) (40 * dp), (int) (14 * dp), (int) (40 * dp), (int) (22 * dp));
        jText = new TextView(this);
        jText.setTextColor(Color.WHITE);
        jText.setTextSize(26);
        jText.setGravity(Gravity.CENTER);
        jText.setTextDirection(View.TEXT_DIRECTION_LTR);
        jProg = new ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal);
        jProg.setLayoutDirection(View.LAYOUT_DIRECTION_LTR);
        jProg.setMax(1000);
        jProg.setProgressTintList(ColorStateList.valueOf(0xFFF3B21B));
        jProg.setProgressBackgroundTintList(ColorStateList.valueOf(0xFFFFFFFF));
        jBox.addView(jText, new LinearLayout.LayoutParams(-1, -2));
        LinearLayout.LayoutParams pl = new LinearLayout.LayoutParams(-1, (int) (10 * dp));
        pl.topMargin = (int) (8 * dp);
        jBox.addView(jProg, pl);
        jBox.setVisibility(View.GONE);
        root.addView(jBox, new FrameLayout.LayoutParams(-1, -2, Gravity.BOTTOM));
    }

    private static String clock(long ms) {
        long s = ms / 1000;
        return s >= 3600 ? String.format(java.util.Locale.US, "%d:%02d:%02d", s / 3600, s / 60 % 60, s % 60)
                : String.format(java.util.Locale.US, "%d:%02d", s / 60, s % 60);
    }

    /* seconds of film per second of holding (t in ms); the top speed crosses any film in about 12 seconds */
    private static double holdSpeed(long t, long durMs) {
        double top = Math.max(30, Math.min(1200, durMs / 12000.0));
        return Math.min(top, t < 1000 ? 20 : t < 2500 ? 60 : t < 4000 ? 240 : t < 6000 ? 600 : 1200);
    }

    private void jump(int dir, int key, KeyEvent e) {
        long d = player.getDuration();
        if (d == C.TIME_UNSET || d <= 0) {
            if (dir < 0) player.seekBack(); else player.seekForward();
            showBar(false); return;
        }
        long n = SystemClock.uptimeMillis();
        boolean fresh = jDir == 0;
        boolean held = !fresh && jDir == dir && jKey == key && (e.getRepeatCount() > 0 || (jUp > 0 && n - jUp < 120));
        if (fresh) { jTo = player.getCurrentPosition(); view.hideController(); view.requestFocus(); jBox.setVisibility(View.VISIBLE); }
        if (held) jTo += (long) (dir * Math.min(500, n - jLast) * holdSpeed(n - jStart, d));
        else { jStart = n; jTo += dir * 10000L; }
        jDir = dir; jKey = key; jLast = n; jUp = 0;
        jTo = Math.max(0, Math.min(d - 3000, jTo));
        jText.setText((dir < 0 ? "◀◀  " : "") + clock(jTo) + " / " + clock(d) + (dir > 0 ? "  ▶▶" : ""));
        jProg.setProgress((int) (jTo * 1000 / d));
        h.removeCallbacks(jDone); h.postDelayed(jDone, 1200);
    }

    private void commitJump() {
        h.removeCallbacks(jDone);
        if (jDir == 0) return;
        jDir = 0; jKey = 0; jUp = 0;
        jBox.setVisibility(View.GONE);
        if (player == null || done) return;
        player.seekTo(jTo);
        showBar(false);
    }

    /* the remote: ◀ ▶ move, OK pauses, ▲ ▼ open the bar; when the bar is open the arrows move between its buttons */
    @Override
    public boolean dispatchKeyEvent(KeyEvent e) {
        if (player != null && e.getAction() == KeyEvent.ACTION_DOWN) {
            int k = e.getKeyCode();
            View f = getCurrentFocus();
            boolean onPlay = f != null && f.getId() == androidx.media3.ui.R.id.exo_play_pause;
            boolean barOpen = view.isControllerFullyVisible();
            boolean onBar = f != null && f.getId() == androidx.media3.ui.R.id.exo_progress;
            if (jDir != 0 && k != jKey) commitJump();
            if (k == KeyEvent.KEYCODE_DPAD_LEFT || k == KeyEvent.KEYCODE_MEDIA_REWIND) {
                if (!barOpen || onPlay || onBar || jDir != 0 || k == KeyEvent.KEYCODE_MEDIA_REWIND) { jump(-1, k, e); return true; }
            } else if (k == KeyEvent.KEYCODE_DPAD_RIGHT || k == KeyEvent.KEYCODE_MEDIA_FAST_FORWARD) {
                if (!barOpen || onPlay || onBar || jDir != 0 || k == KeyEvent.KEYCODE_MEDIA_FAST_FORWARD) { jump(+1, k, e); return true; }
            } else if (k == KeyEvent.KEYCODE_DPAD_UP || k == KeyEvent.KEYCODE_DPAD_DOWN) {
                if (!barOpen) { showBar(true); return true; }
            } else if (k == KeyEvent.KEYCODE_DPAD_CENTER || k == KeyEvent.KEYCODE_ENTER || k == KeyEvent.KEYCODE_NUMPAD_ENTER) {
                if (!barOpen) { player.setPlayWhenReady(!player.getPlayWhenReady()); showBar(true); return true; }
            } else if (k == KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE || k == KeyEvent.KEYCODE_SPACE) {
                player.setPlayWhenReady(!player.getPlayWhenReady()); showBar(false); return true;
            } else if (k == KeyEvent.KEYCODE_BACK) {
                if (barOpen) { view.hideController(); return true; }
                close(); return true;
            }
        }
        if (e.getAction() == KeyEvent.ACTION_UP && jDir != 0 && e.getKeyCode() == jKey) {
            jUp = SystemClock.uptimeMillis();
            h.removeCallbacks(jDone); h.postDelayed(jDone, 350);
            return true;
        }
        if (e.getKeyCode() == KeyEvent.KEYCODE_BACK) return true;
        return super.dispatchKeyEvent(e);
    }

    private void close() {
        if (done) return;
        done = true;
        if (jDir != 0 && player != null) { jDir = 0; player.seekTo(jTo); }
        h.removeCallbacksAndMessages(null);
        keep(true);
        Intent r = new Intent();
        r.putExtra("end", finished);
        if (player != null) {
            long d = player.getDuration();
            r.putExtra("pos", (int) Math.max(0, player.getCurrentPosition()));
            r.putExtra("dur", d == C.TIME_UNSET ? 0 : (int) d);
            player.stop();
        }
        setResult(RESULT_OK, r);
        finish();
    }

    private boolean stopped = false;

    @Override
    protected void onPause() {
        super.onPause();
        if (!done) keep(true);
    }

    /* another app is on the screen: save, and free the picture decoder and the subscription connection */
    @Override
    protected void onStop() {
        super.onStop();
        if (player != null && !done) {
            keep(true);
            stopped = true;
            wasPlaying = player.getPlayWhenReady();
            player.setPlayWhenReady(false);
            player.stop();
        }
    }

    /* back to the movie: go on from the same second */
    @Override
    protected void onStart() {
        super.onStart();
        if (player != null && stopped && !done) {
            stopped = false; tries = 0;
            player.prepare();
            player.setPlayWhenReady(wasPlaying);
        }
    }

    @Override
    protected void onDestroy() {
        super.onDestroy();
        if (player != null) { player.release(); player = null; }
    }
}
