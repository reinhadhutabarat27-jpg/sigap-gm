import com.android.apksig.ApkSigner;
import java.io.*; import java.security.*; import java.security.cert.X509Certificate; import java.util.*;
/** Penanda tangan APK minimal (skema v2; cukup untuk Android 7.0+ / minSdk 24) memakai pustaka apksig. Pemakaian: Sign keystore pass alias in.apk out.apk */
public class Sign {
  public static void main(String[] a) throws Exception {
    KeyStore ks = KeyStore.getInstance("PKCS12"); try (FileInputStream f = new FileInputStream(a[0])) { ks.load(f, a[1].toCharArray()); }
    PrivateKey k = (PrivateKey) ks.getKey(a[2], a[1].toCharArray());
    X509Certificate c = (X509Certificate) ks.getCertificate(a[2]);
    ApkSigner.SignerConfig sc = new ApkSigner.SignerConfig.Builder("SIGAPGM", k, Collections.singletonList(c)).build();
    new ApkSigner.Builder(Collections.singletonList(sc)).setInputApk(new File(a[3])).setOutputApk(new File(a[4])).setMinSdkVersion(24).setV1SigningEnabled(false).setV2SigningEnabled(true).build().sign();
    System.out.println("Signed " + a[4]);
  }
}
