import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';

export function createStorage(options: {
  endpoint: string;
  bucket: string;
  accessKeyId: string;
  secretAccessKey: string;
}) {
  const client = new S3Client({
    endpoint: options.endpoint,
    region: 'auto',
    credentials: {
      accessKeyId: options.accessKeyId,
      secretAccessKey: options.secretAccessKey,
    },
  });

  return {
    async upload(key: string, contents: Uint8Array, contentType: string) {
      await client.send(new PutObjectCommand({
        Bucket: options.bucket,
        Key: key,
        Body: contents,
        ContentType: contentType,
      }));
    },

    async get(key: string) {
      return client.send(new GetObjectCommand({ Bucket: options.bucket, Key: key }));
    },

    async delete(key: string) {
      await client.send(new DeleteObjectCommand({ Bucket: options.bucket, Key: key }));
    },
  };
}
