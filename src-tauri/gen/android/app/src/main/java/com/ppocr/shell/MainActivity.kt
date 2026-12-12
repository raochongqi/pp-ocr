package com.ppocr.shell

import android.os.Bundle
import android.view.View
import androidx.activity.OnBackPressedCallback
import androidx.activity.enableEdgeToEdge
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat

class MainActivity : TauriActivity() {
  override fun onCreate(savedInstanceState: Bundle?) {
    // 全平台 edge-to-edge（用户 2026-12-12 S1 裁决）：内容画到系统栏底下，让位高度由 systemInsetsCss 报给前端
    // 只保留默认的 edge-to-edge；API 26–28 上窗口不让位，状态栏那条由 set_system_bars 刷成顶栏同色
    // （处置口径来自 lead 2026-12-12T18:2x 的转达，待用户追认：A 不成就退回 B）
    enableEdgeToEdge()
    // enableEdgeToEdge 在 API 26–28 只改 systemUiVisibility，窗口仍被系统排在状态栏之下；
    // 再显式要一次 decorFitsSystemWindows=false，让窗口自己画到系统栏底下
    WindowCompat.setDecorFitsSystemWindows(window, false)
    super.onCreate(savedInstanceState)
    instance = this
    onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
      override fun handleOnBackPressed() {
        if (!nativeBack()) exitApp()
      }
    })
  }

  /**
   * 根界面的返回键：整支退出应用，而不是只 finish 掉 Activity。
   *
   * Tauri/wry 把 WebView 挂在 Activity 上，Activity 销毁时那条 WebView 配置一并被删；
   * 进程若留在缓存里，下次点图标进来是个空 Activity（白屏），见 tauri-apps/tauri#15671。
   * 结束进程让下次进入是一次干净的冷启动。
   */
  private fun exitApp() {
    finishAndRemoveTask()
    android.os.Process.killProcess(android.os.Process.myPid())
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
     * 状态栏刷成顶栏同色（API 26 上窗口不让 edge-to-edge，透明的状态栏会露出系统不透明底），
     * 导航栏刷成页面底色。两条栏的图标亮度各自按底色算。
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
     * 口径：insets 表示「系统栏压住内容多少」——某方向上内容外侧剩下的空间已 ≥ 系统栏高度，
     * 说明那条栏已被窗口让开，该方向返回 0，绝不重复让位（API 26 上窗口通常已被系统排在状态栏之下）。
     *
     * @return [上, 下, 左, 右]，单位 CSS px（已除以 density）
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
      // 口径（§1.1 的判断规则）：insets 表示「系统栏压住内容多少」。
      // 窗口若已被系统排在系统栏之下（API 26 上 enableEdgeToEdge 不生效就是这种情况），
      // 那个方向上内容并没有被压住 → 返回 0，绝不重复让位。
      // 基准一律用「屏幕坐标 + 真实屏幕尺寸」：window 内坐标在两种情况下含义不同。
      val loc = IntArray(2)
      content.getLocationOnScreen(loc)
      val realSize = android.graphics.Point()
      @Suppress("DEPRECATION")
      activity.windowManager.defaultDisplay.getRealSize(realSize)
      val density = activity.resources.displayMetrics.density
      val screenW = realSize.x
      val screenH = realSize.y
      // 内容视图外侧还剩多少空间；该方向剩下的空间已经 >= 系统栏高度，说明栏已被让开
      val spareTop = loc[1]
      val spareBottom = maxOf(0, screenH - (loc[1] + content.height))
      val spareLeft = loc[0]
      val spareRight = maxOf(0, screenW - (loc[0] + content.width))
      val top = maxOf(0, bars.top - spareTop)
      val bottom = maxOf(0, bars.bottom - spareBottom)
      // 三键导航在横屏会挪到右侧，那是系统栏、必须让位（与「刘海/挖孔不做」是两件事）
      val left = maxOf(0, bars.left - spareLeft)
      val right = maxOf(0, bars.right - spareRight)
      return intArrayOf(
        Math.round(top / density),
        Math.round(bottom / density),
        Math.round(left / density),
        Math.round(right / density)
      )
    }
  }
}
