import { existsSync } from "node:fs";
import path from "node:path";

/**
 * Görsel çözücü — yalnızca sunucuda çalışır (Server Component / build zamanı).
 *
 * `public/` altındaki gerçek dosyayı arar; dosya yoksa `undefined` döner ve
 * arayüz renkli harf yer tutucusuna düşer. Böylece görsel eklemek için kod
 * değiştirmek gerekmez, dosyayı klasöre bırakmak yeterlidir.
 */

const EXTENSIONS = ["png", "webp", "jpg", "jpeg", "svg", "avif"];
const PUBLIC_DIR = path.join(process.cwd(), "public");

function resolveAsset(folder: string, name: string): string | undefined {
  const slug = name.trim().toLowerCase().replace(/\s+/g, "-");

  for (const extension of EXTENSIONS) {
    const relative = `${folder}/${slug}.${extension}`;
    if (existsSync(path.join(PUBLIC_DIR, relative))) return `/${relative}`;
  }

  return undefined;
}

/** `public/teams/<takım etiketi>.png` — örn. `sen.png`, `g2.png` */
export function teamLogo(tag: string): string | undefined {
  return resolveAsset("teams", tag);
}

/** `public/players/<IGN>.png` — örn. `zekken.png` */
export function playerPhoto(ign: string): string | undefined {
  return resolveAsset("players", ign);
}

/** `public/agents/<ajan adı>.png` — örn. `jett.png` */
export function agentIcon(name: string): string | undefined {
  return resolveAsset("agents", name);
}
