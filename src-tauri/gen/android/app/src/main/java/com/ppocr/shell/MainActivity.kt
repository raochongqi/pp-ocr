package com.ppocr.shell

import android.os.Bundle
import android.view.View
import androidx.activity.enableEdgeToEdge

class MainActivity : TauriActivity() {
  override fun onCreate(savedInstanceState: Bundle?) {
    enableEdgeToEdge()
    super.onCreate(savedInstanceState)
    instance = this
  }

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
