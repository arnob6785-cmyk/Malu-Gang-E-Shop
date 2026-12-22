import heroVaultImg from '../assets/images/hero_vault_showcase_1797860905542.jpg';
import gameIdsImg from '../assets/images/cat_game_ids_1797860906509.jpg';
import supercarsImg from '../assets/images/cat_supercars_1797860904044.jpg';
import xsuitsImg from '../assets/images/cat_xsuits_1797860906174.jpg';
import ucGemsImg from '../assets/images/cat_uc_gems_1797860907377.jpg';
import popularityImg from '../assets/images/cat_popularity_1797860907680.jpg';
import { isAllowedMediaUrl } from './storage';
import type { ImageKey, Listing } from '../types';

export const IMAGE_MAP: Record<ImageKey, string> = {
  vault: heroVaultImg,
  game_ids: gameIdsImg,
  supercars: supercarsImg,
  xsuits: xsuitsImg,
  uc_gems: ucGemsImg,
  popularity: popularityImg,
};

export function resolveListingImage(
  listing: Pick<Listing, 'imageKey' | 'imageUrl'> & { media?: Listing['media'] }
): string {
  const uploadedPhoto = listing.media?.find(
    (m) => m.type === 'image' && isAllowedMediaUrl(m.url)
  );
  if (uploadedPhoto) return uploadedPhoto.url;
  if (listing.imageUrl && isAllowedMediaUrl(listing.imageUrl)) {
    return listing.imageUrl;
  }
  return IMAGE_MAP[listing.imageKey] || heroVaultImg;
}
