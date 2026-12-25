plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}
android {
    namespace = "id.sun.trackingtrip"
    compileSdk = 34
    defaultConfig {
        applicationId = "id.sun.trackingtrip"
        minSdk = 24
        targetSdk = 34
        versionCode = 2
        versionName = "1.1"
    }
    // Kunci tanda tangan TETAP (GitHub Secrets). Kalau berganti, HP menolak pembaruan aplikasi.
    signingConfigs {
        create("rilis") {
            storeFile = file(System.getenv("KUNCI_FILE") ?: "kunci.p12")
            storePassword = System.getenv("KUNCI_SANDI")
            keyAlias = "sun"
            keyPassword = System.getenv("KUNCI_SANDI")
            storeType = "pkcs12"
        }
    }
    buildTypes { release { isMinifyEnabled = false; signingConfig = signingConfigs.getByName("rilis") } }
    compileOptions { sourceCompatibility = JavaVersion.VERSION_17; targetCompatibility = JavaVersion.VERSION_17 }
    kotlinOptions { jvmTarget = "17" }
}
dependencies { implementation("androidx.core:core:1.13.1") }
