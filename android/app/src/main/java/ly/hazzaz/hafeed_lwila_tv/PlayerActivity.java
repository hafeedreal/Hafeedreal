package ly.hazzaz.hafeed_lwila_tv;

import android.app.Activity;
import android.content.Intent;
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
import android.view.Gravity;
import android.widget.FrameLayout;
import android.widget.TextView;
import androidx.media3.ui.DefaultTimeBar;
import androidx.media3.ui.PlayerView;

/* Full-screen movie player: plays MKV/MP4/HLS, and FFmpeg decodes every sound type (Dolby, DTS, TrueHD...) */
public class PlayerActivity extends Activity {
    private ExoPlayer player;
    private PlayerView view;
    private boolean done;
    private int tries = 0;
    private final Handler h = new Handler(Looper.getMainLooper());
    private TextView note;

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        requestWindowFeature(Window.FEATURE_NO_TITLE);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_FULLSCREEN | WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        String url = getIntent().getStringExtra("u");
        int pos = getIntent().getIntExtra("p", 0);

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
                if (done) return;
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
                    if (done || player == null) return;
                    player.prepare();
                    player.setPlayWhenReady(true);
                }, w * 1000L);
            }
            @Override
            public void onPlaybackStateChanged(int state) {
                if (state == Player.STATE_ENDED) close();
                if (state == Player.STATE_READY) { note.setVisibility(View.GONE); }
            }
            @Override
            public void onIsPlayingChanged(boolean playing) {
                if (playing) { tries = 0; note.setVisibility(View.GONE); }
            }
        });
        if (url != null) {
            player.setMediaItem(MediaItem.fromUri(url), (long) pos);
            player.setPlayWhenReady(true);
            player.prepare();
        }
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

    /* the remote: ◀ ▶ jump 10 seconds, OK pauses, ▲ ▼ open the bar; when the bar is open the arrows move between its buttons */
    @Override
    public boolean dispatchKeyEvent(KeyEvent e) {
        if (player != null && e.getAction() == KeyEvent.ACTION_DOWN) {
            int k = e.getKeyCode();
            View f = getCurrentFocus();
            boolean onPlay = f != null && f.getId() == androidx.media3.ui.R.id.exo_play_pause;
            boolean barOpen = view.isControllerFullyVisible();
            if (k == KeyEvent.KEYCODE_DPAD_LEFT || k == KeyEvent.KEYCODE_MEDIA_REWIND) {
                if (!barOpen || onPlay || k == KeyEvent.KEYCODE_MEDIA_REWIND) { player.seekBack(); showBar(false); return true; }
            } else if (k == KeyEvent.KEYCODE_DPAD_RIGHT || k == KeyEvent.KEYCODE_MEDIA_FAST_FORWARD) {
                if (!barOpen || onPlay || k == KeyEvent.KEYCODE_MEDIA_FAST_FORWARD) { player.seekForward(); showBar(false); return true; }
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
        if (e.getKeyCode() == KeyEvent.KEYCODE_BACK) return true;
        return super.dispatchKeyEvent(e);
    }

    private void close() {
        if (done) return;
        done = true;
        h.removeCallbacksAndMessages(null);
        Intent r = new Intent();
        if (player != null) {
            long d = player.getDuration();
            r.putExtra("pos", (int) Math.max(0, player.getCurrentPosition()));
            r.putExtra("dur", d == C.TIME_UNSET ? 0 : (int) d);
            player.stop();
        }
        setResult(RESULT_OK, r);
        finish();
    }

    @Override
    protected void onStop() {
        super.onStop();
        if (player != null && !done) player.setPlayWhenReady(false);
    }

    @Override
    protected void onDestroy() {
        super.onDestroy();
        if (player != null) { player.release(); player = null; }
    }
}
