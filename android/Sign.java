// Standalone test-build signing, using the Android Open Source Project's
// standard APK signer/verifier. This class is never included in the game.
import com.android.apksig.ApkSigner;
import com.android.apksig.ApkVerifier;
import java.io.File;
import java.io.FileInputStream;
import java.security.KeyStore;
import java.security.PrivateKey;
import java.security.cert.X509Certificate;
import java.util.List;

public final class Sign {
    public static void main(String[] args) throws Exception {
        KeyStore keys = KeyStore.getInstance("PKCS12");
        char[] password = System.getenv("NG_LOCAL_PASSWORD").toCharArray();
        try (FileInputStream input = new FileInputStream(args[0])) {
            keys.load(input, password);
        }
        PrivateKey key = (PrivateKey) keys.getKey("local", password);
        X509Certificate cert = (X509Certificate) keys.getCertificate("local");
        ApkSigner.SignerConfig signer = new ApkSigner.SignerConfig.Builder("local", key, List.of(cert)).build();
        File apk = new File(args[2]);
        new ApkSigner.Builder(List.of(signer))
                .setInputApk(new File(args[1])).setOutputApk(apk)
                .setMinSdkVersion(26).setV1SigningEnabled(false)
                .setV2SigningEnabled(true).setV3SigningEnabled(true)
                .setV4SigningEnabled(false).build().sign();
        ApkVerifier.Result result = new ApkVerifier.Builder(apk).build().verify();
        if (!result.isVerified() || !result.isVerifiedUsingV2Scheme() || !result.isVerifiedUsingV3Scheme())
            throw new IllegalStateException(result.getAllErrors().toString());
        System.out.println("Android APK verified (v2 and v3)");
    }
}
