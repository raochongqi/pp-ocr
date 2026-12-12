package com.ppocr.shell

import android.os.Bundle
import android.view.View
import androidx.activity.OnBackPressedCallback

class MainActivity : TauriActivity() {
  override fun onCreate(savedInstanceState: Bundle?) {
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
     * 设置状态栏与导航栏颜色。
     *
     * @param color 0xRRGGBB
     * @param light 是否使用深色图标
     */
    @JvmStatic
    fun setSystemBars(color: Int, light: Boolean) {
      val activity = instance ?: return
      activity.runOnUiThread {
        val window = activity.window
        window.statusBarColor = color
        window.navigationBarColor = color
        val flags = View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR or View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR
        val current = window.decorView.systemUiVisibility
        window.decorView.systemUiVisibility =
          if (light) current or flags else current and flags.inv()
      }
    }
  }
}
