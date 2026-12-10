export function imageSyncHash(front: string, back: string) {
  const hasher = new Bun.CryptoHasher("md5");
  hasher.update(`${front}|${back}`);
  return hasher.digest("hex");
}

type ImageRow = {
  frontImage: string;
  backImage: string;
  processedFrontImage: string | null;
  processedThumbnailImage: string | null;
  processedBackImage: string | null;
  imageSyncHash: string | null;
};

export function backImageOnly(row: ImageRow) {
  return (
    row.backImage !== "" &&
    row.processedBackImage === null &&
    row.processedFrontImage !== null &&
    row.processedThumbnailImage !== null &&
    row.imageSyncHash === imageSyncHash(row.frontImage, "")
  );
}
