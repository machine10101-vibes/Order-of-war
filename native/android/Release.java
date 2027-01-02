package games.grt.orderofwar;

import java.io.*;
import java.nio.ByteBuffer;
import java.nio.ByteOrder;
import java.security.*;
import java.security.spec.X509EncodedKeySpec;
import java.util.Arrays;
import java.util.Base64;

// The signature covers the format, platform, build number, length and SHA-256.
final class Release {
    final int code, size;
    private final byte[] digest;
    Release(byte[] header, byte[] pem) throws Exception {
        if(header.length!=432) throw new IOException("Invalid release length");
        byte[] der=Base64.getDecoder().decode(new String(pem,"US-ASCII")
            .replace("-----BEGIN PUBLIC KEY-----","").replace("-----END PUBLIC KEY-----","").replaceAll("\\s",""));
        Signature verifier=Signature.getInstance("SHA256withRSA");
        verifier.initVerify(KeyFactory.getInstance("RSA").generatePublic(new X509EncodedKeySpec(der)));
        verifier.update(header,0,48);
        if(!verifier.verify(header,48,384)) throw new GeneralSecurityException("Invalid signature");
        ByteBuffer fields=ByteBuffer.wrap(header).order(ByteOrder.LITTLE_ENDIAN);
        if(fields.getInt()!=0x31574f4f || fields.getInt()!=1) throw new IOException("Unexpected platform");
        code=fields.getInt();
        size=fields.getInt();
        if(code<=0||code>99999999||size<1||size>64*1024*1024) throw new IOException("Invalid update");
        digest=Arrays.copyOfRange(header,16,48);
    }
    String version(){return code/10000+"."+code/100%100+"."+code%100;}
    String filename(){return "Order-of-War-"+version()+".apk";}
    static void download(InputStream in,OutputStream out,int size,java.util.function.IntConsumer progress) throws IOException {
        byte[] buf=new byte[32768];
        int total=0,last=-1;
        for(int n;(n=in.read(buf))!=-1;){
            if(n>size-total)throw new IOException("Update too large");
            out.write(buf,0,n);
            total+=n;
            int percent=(int)(100L*total/size);
            if(percent!=last){progress.accept(percent);last=percent;}
        }
        if(total!=size)throw new EOFException("Incomplete download");
    }
    boolean valid(File file) throws Exception {
        if(file.length()!=size)return false;
        MessageDigest sha=MessageDigest.getInstance("SHA-256");
        try(InputStream in=new FileInputStream(file)){
            byte[] buf=new byte[65536];
            for(int n;(n=in.read(buf))!=-1;)sha.update(buf,0,n);
        }
        return MessageDigest.isEqual(sha.digest(),digest);
    }
    static void copy(InputStream in,OutputStream out,int max) throws IOException {
        byte[] buf=new byte[32768];
        for(int n;(n=in.read(buf))!=-1;){
            if((max-=n)<0)throw new IOException("Update too large");
            out.write(buf,0,n);
        }
    }
    static byte[] read(InputStream in,int limit) throws IOException {
        try(InputStream source=in;ByteArrayOutputStream out=new ByteArrayOutputStream()){
            copy(source,out,limit);return out.toByteArray();
        }
    }
}
