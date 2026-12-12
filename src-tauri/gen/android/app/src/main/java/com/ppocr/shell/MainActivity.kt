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
  }
}
