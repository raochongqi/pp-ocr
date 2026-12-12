package com.ppocr.shell

import android.os.Bundle
import android.view.View
import androidx.activity.OnBackPressedCallback
import androidx.activity.enableEdgeToEdge
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat

class MainActivity : TauriActivity() {
  override fun onCreate(savedInstanceState: Bundle?) {
    // 全平台 edge-to-edge（用户 2026-12-12 S1 裁决）：内容画到系统栏底下，让位高度由 systemInsetsCss 报给前端
    enableEdgeToEdge()
    super.onCreate(savedInstanceState)
    instance = this
    onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
      override fun handleOnBackPressed() {
        if (!nativeBack()) finish()
      }
    })
  }

  /**
   * 返回键交给前端决定：前端能处理时返回 true 并投递 `app-back` 事件，
   * 处理不了（例如已经停在下拉不出抽屉的选择器态）返回 false，由 Activity 交还系统。
   */
  private external fun nativeBack(): Boolean

  companion object {
    /** 当前实例，供 Rust 侧设置系统栏配色。 */
    private var instance: MainActivity? = null

    /**
     * 设置状态栏与导航栏的颜色与图标亮度。
     *
     * 关掉 edge-to-edge 后两条栏由系统绘制、不再被 WebView 盖住，
     * 所以各自跟自己旁边那一块对齐：状态栏贴顶栏，导航栏贴页面底色。
     *
     * @param status 状态栏颜色 0xAARRGGBB
     * @param nav 导航栏颜色 0xAARRGGBB
     * @param statusLight 状态栏是否用深色图标（浅色底传 true）
     * @param navLight 导航栏是否用深色图标
     */
    @JvmStatic
    fun setSystemBars(status: Int, nav: Int, statusLight: Boolean, navLight: Boolean) {
      val activity = instance ?: return
      activity.runOnUiThread {
        val window = activity.window
        window.statusBarColor = status
        window.navigationBarColor = nav
        val current = window.decorView.systemUiVisibility
        val statusFlag = View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR
        val navFlag = View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR
        var flags = current
        flags = if (statusLight) flags or statusFlag else flags and statusFlag.inv()
        flags = if (navLight) flags or navFlag else flags and navFlag.inv()
        window.decorView.systemUiVisibility = flags
      }
    }

    /**
     * 系统栏此刻实际压住内容的高度（CSS px）。
     *
     * 系统让位时（Android ≤ 14、没开 edge-to-edge），内容视图本来就落在两条栏之间，返回 0 / 0；
     * Android 15 起 targetSdk ≥ 35 的应用被强制 edge-to-edge，WebView 铺满整屏，这里按
     * 「窗口 inset − 内容视图在窗口里的偏移」算出真正还要让出的高度。
     *
     * @return [上, 下]，单位 CSS px（已除以 density）
     */
    @JvmStatic
    fun systemInsetsCss(): IntArray {
      val activity = instance ?: return intArrayOf(0, 0, 0, 0)
      val content = activity.findViewById<View>(android.R.id.content) ?: return intArrayOf(0, 0, 0, 0)
      val decor = activity.window.decorView
      // 用 androidx 的兼容层：直接读 WindowInsets 的 getSystemWindowInsets() 在 API 26 上抛
      // NoSuchMethodError（模拟器日志实测），WindowInsetsCompat 会自己按版本降级
      val compat = ViewCompat.getRootWindowInsets(decor) ?: return intArrayOf(0, 0, 0, 0)
      val bars = compat.getInsets(WindowInsetsCompat.Type.systemBars())
      // 必须在「屏幕坐标」里比：insets 是窗口坐标，窗口若已被系统排在状态栏之下（API 26 上
      // enableEdgeToEdge 不生效，窗口直接是让位后的），用窗口内坐标会把状态栏算两遍
      val loc = IntArray(2)
      content.getLocationOnScreen(loc)
      val metrics = activity.resources.displayMetrics
      val density = metrics.density
      val screenW = metrics.widthPixels
      val screenH = metrics.heightPixels
      val top = maxOf(0, bars.top - loc[1])
      val bottom = maxOf(0, bars.bottom - (screenH - (loc[1] + content.height)))
      // 三键导航在横屏会挪到右侧，那是系统栏、必须让位（与「刘海/挖孔不做」是两件事）
      val left = maxOf(0, bars.left - loc[0])
      val right = maxOf(0, bars.right - (screenW - (loc[0] + content.width)))
      return intArrayOf(
        Math.round(top / density),
        Math.round(bottom / density),
        Math.round(left / density),
        Math.round(right / density)
      )
    }
  }
}
