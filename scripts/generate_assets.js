'use strict';

const fs = require('fs');
const path = require('path');

const COMFY_URL = 'http://127.0.0.1:8188';
const ASSETS_DIR = path.join(__dirname, '..', 'public', 'assets');
const ROLES_DIR = path.join(ASSETS_DIR, 'roles');
const SCENES_DIR = path.join(ASSETS_DIR, 'scenes');

fs.mkdirSync(ROLES_DIR, { recursive: true });
fs.mkdirSync(SCENES_DIR, { recursive: true });

const STYLE =
  'stylized dark gothic storybook digital painting, expressive character portrait, painterly brushwork, dramatic rim lighting, rich atmospheric colors, dark midnight vignette background, tabletop board game card illustration style, high quality, no text, no letters, no watermark';

const NEGATIVE =
  'text, watermark, signature, logo, letters, blurry, low quality, bad anatomy, extra limbs, deformed hands, frame border';

const ASSETS = [
  // Landing Emblem Logo (512x512)
  {
    out: path.join(ASSETS_DIR, 'logo.png'),
    width: 512,
    height: 512,
    seed: 404,
    prompt:
      'iconic dark gothic vampire game emblem crest medallion centered on deep midnight black background, dramatic crimson full blood moon glowing behind a sleek gothic winged bat silhouette with gleaming silver fangs and subtle gothic ornate crimson-and-silver filigree crest, rich painterly game icon illustration, crisp bold silhouette, high contrast, symmetrical centered composition, no text, no letters, no watermark'
  },
  // Backdrops (16:9)
  {
    out: path.join(ASSETS_DIR, 'bg-night.png'),
    width: 1024,
    height: 576,
    seed: 101,
    prompt:
      'stylized dark gothic medieval village at night, glowing crimson crescent moon in misty midnight sky, crooked timber cottages with warm flickering candlelit windows, cobbled village square, atmospheric painterly game background, rich shadows, no text, no characters'
  },
  {
    out: path.join(ASSETS_DIR, 'bg-day.png'),
    width: 1024,
    height: 576,
    seed: 102,
    prompt:
      'stylized medieval gothic village square at golden sunrise dawn, amber morning mist breaking through moody slate clouds, timber houses around stone council plaza with lit torches, atmospheric painterly game background, no text, no characters'
  },
  // 12 Role Portraits (512x512)
  {
    out: path.join(ROLES_DIR, 'vampir.png'),
    width: 512,
    height: 512,
    seed: 201,
    prompt: `aristocratic gothic vampire noble in high-collared black and crimson velvet cloak, pale skin, glowing red eyes, subtle fangs, crimson moonlight rim light, ${STYLE}`
  },
  {
    out: path.join(ROLES_DIR, 'doktor.png'),
    width: 512,
    height: 512,
    seed: 202,
    prompt: `mysterious gothic village healer doctor holding a glowing emerald green lantern and healing potion vial, dark leather coat with subtle silver medical emblem, warm emerald rim light, ${STYLE}`
  },
  {
    out: path.join(ROLES_DIR, 'deli.png'),
    width: 512,
    height: 512,
    seed: 203,
    prompt: `whimsical eerie gothic jester lunatic holding a cracked porcelain theatrical mask, mischievous wide eyes, tattered violet and gold collar, swirling purple mist, ${STYLE}`
  },
  {
    out: path.join(ROLES_DIR, 'polis.png'),
    width: 512,
    height: 512,
    seed: 204,
    prompt: `stern gothic town watch captain sheriff in dark navy trench coat with gleaming brass badge and heavy iron lantern, cobalt blue moonlight rim light, ${STYLE}`
  },
  {
    out: path.join(ROLES_DIR, 'gozcu.png'),
    width: 512,
    height: 512,
    seed: 205,
    prompt: `sharp-eyed nocturnal gothic lookout scout on a misty rooftop holding an antique brass spyglass telescope, hooded cloak, glowing cyan moonlight rim light, ${STYLE}`
  },
  {
    out: path.join(ROLES_DIR, 'buyucu.png'),
    width: 512,
    height: 512,
    seed: 206,
    prompt: `mystic gothic arcane wizard mage conjuring a glowing violet protective rune barrier orb between hands, starry dark hood, arcane purple energy sparks, ${STYLE}`
  },
  {
    out: path.join(ROLES_DIR, 'avci.png'),
    width: 512,
    height: 512,
    seed: 207,
    prompt: `fearless gothic vampire hunter in wide-brimmed dark hat and weathered leather coat, holding a gleaming silver crossbow and wooden stake, cool silver moonlight rim light, ${STYLE}`
  },
  {
    out: path.join(ROLES_DIR, 'ispiyoncu.png'),
    width: 512,
    height: 512,
    seed: 208,
    prompt: `clever secretive gothic informant spy in shadowed hooded cloak peeking over a wax-sealed parchment dossier scroll by candlelight, warm golden rim light, ${STYLE}`
  },
  {
    out: path.join(ROLES_DIR, 'serikatil.png'),
    width: 512,
    height: 512,
    seed: 209,
    prompt: `sinister masked gothic lone assassin serial killer in dark weathered cloak holding a gleaming curved steel dagger, cold misty alley, sharp crimson glint, ${STYLE}`
  },
  {
    out: path.join(ROLES_DIR, 'survivor.png'),
    width: 512,
    height: 512,
    seed: 210,
    prompt: `resilient battle-worn medieval village survivor holding a sturdy iron-rimmed wooden shield and torch, determined expression, warm amber firelight glow, ${STYLE}`
  },
  {
    out: path.join(ROLES_DIR, 'hirsiz.png'),
    width: 512,
    height: 512,
    seed: 211,
    prompt: `agile gothic shadow rogue thief wearing sleek domino eye mask and dark scarf, tossing an ornate antique skeleton key in gloved hand, subtle gold moonlight, ${STYLE}`
  },
  {
    out: path.join(ROLES_DIR, 'bombaci.png'),
    width: 512,
    height: 512,
    seed: 212,
    prompt: `chaotic grinning gothic demolitions alchemist bomber in brass goggles holding a bundle of red dynamite sticks with a bright glowing sparking fuse, fiery orange glow, ${STYLE}`
  },
  {
    out: path.join(ROLES_DIR, 'soytari.png'),
    width: 512,
    height: 512,
    seed: 213,
    prompt: `cunning charismatic medieval gothic court jester trickster in ornate crimson and antique-gold diamond harlequin doublet with brass jingle bells on three-pointed fool cap, theatrical sly mischievous grin, holding an ornate carved jester marotte scepter with a subtle hangman rope loop charm, warm golden torchlight rim light, misty medieval wooden gallows silhouette in dark midnight background, ${STYLE}`
  },
  // 4 Corrupted / Evil Variant Portraits (512x512 — distinct crimson & dark sinister palette)
  {
    out: path.join(ROLES_DIR, 'kotu_polis.png'),
    width: 512,
    height: 512,
    seed: 301,
    prompt: `corrupted sinister gothic traitor sheriff watch captain in tattered black and blood-crimson coat, cracked tarnished badge, glowing crimson red eyes under dark peaked cap, holding heavy iron chains and a blood-red glowing lantern, ominous deep crimson mist and red rim lighting, ${STYLE}`
  },
  {
    out: path.join(ROLES_DIR, 'kotu_gozcu.png'),
    width: 512,
    height: 512,
    seed: 302,
    prompt: `sinister evil gothic traitor lookout spy on a blood-moon rooftop, dark crimson-lined hooded cloak, menacing smirk, glowing red eye gleaming through an antique brass spyglass telescope, ominous blood-red moonlight rim light and crimson shadows, ${STYLE}`
  },
  {
    out: path.join(ROLES_DIR, 'kotu_buyucu.png'),
    width: 512,
    height: 512,
    seed: 303,
    prompt: `corrupted dark blood-mage gothic sorcerer in black and crimson hooded robes, glowing red eyes, conjuring a menacing scarlet-red cursed rune orb and dark crimson lightning between clawed hands, fiery blood-red arcane aura, ${STYLE}`
  },
  {
    out: path.join(ROLES_DIR, 'kotu_ispiyoncu.png'),
    width: 512,
    height: 512,
    seed: 304,
    prompt: `treacherous villainous gothic dark informant spy in black and deep crimson hooded cloak, sinister glowing red eyes in shadow, holding a blood-stained wax-sealed dossier scroll and concealed crimson-glinting dagger by flickering red candlelight, ominous scarlet rim light, ${STYLE}`
  },
  // 7 Dramatic Morning Feedback Scene Illustrations (512x512, same gothic storybook style & characters)
  {
    out: path.join(SCENES_DIR, 'police_arrest.png'),
    width: 512,
    height: 512,
    seed: 501,
    prompt: `stern gothic town watch captain sheriff in dark navy trench coat with brass badge holding glowing cobalt blue lantern and heavy iron chains stopping a shadowed cloaked intruder at a medieval timber doorway at night, dramatic cobalt moonlight, full bleed scene illustration, no border, ${STYLE}`
  },
  {
    out: path.join(SCENES_DIR, 'police_quiet.png'),
    width: 512,
    height: 512,
    seed: 502,
    prompt: `gothic town watch captain sheriff in dark navy trench coat seen from behind holding a glowing cobalt blue lantern walking away from a quiet shut wooden cottage door in a misty moonlit medieval alley, peaceful silent night, full bleed scene illustration, no border, ${STYLE}`
  },
  {
    out: path.join(SCENES_DIR, 'doctor_heal.png'),
    width: 512,
    height: 512,
    seed: 503,
    prompt: `gothic village healer doctor in dark leather coat carefully bandaging and healing a wounded villager with glowing emerald green restorative magic and lantern light inside a candlelit timber room, hopeful emerald glow, full bleed scene illustration, no border, ${STYLE}`
  },
  {
    out: path.join(SCENES_DIR, 'doctor_tea.png'),
    width: 512,
    height: 512,
    seed: 504,
    prompt: `gothic village healer doctor in dark leather coat sitting calmly at a cozy wooden cottage table enjoying a warm steaming ceramic cup of tea beside his glowing green lantern and warm candle, peaceful humorous quiet night mood, full bleed scene illustration, no border, ${STYLE}`
  },
  {
    out: path.join(SCENES_DIR, 'thief_fail.png'),
    width: 512,
    height: 512,
    seed: 505,
    prompt: `masked gothic shadow rogue thief in domino mask recoiling empty-handed from a glowing violet protective magic barrier shielding a locked medieval wooden door at night, sparks deflecting off barrier, full bleed scene illustration, no border, ${STYLE}`
  },
  {
    out: path.join(SCENES_DIR, 'attack_strike.png'),
    width: 512,
    height: 512,
    seed: 506,
    prompt: `ominous dark cloaked gothic assassin silhouette raising a gleaming curved steel dagger high overhead in a misty medieval alley under crimson blood moonlight ready to strike, dramatic crimson rim light and red shadows, full bleed scene illustration, no border, ${STYLE}`
  },
  {
    out: path.join(SCENES_DIR, 'survivor_shield.png'),
    width: 512,
    height: 512,
    seed: 507,
    prompt: `resilient medieval village survivor fastening and raising a heavy sturdy iron-rimmed wooden shield glowing with warm amber torchlight in a dark gothic courtyard ready to defend against the night, heroic warm amber glow, full bleed scene illustration, no border, ${STYLE}`
  }
];

function buildWorkflow({ prompt, width, height, seed, prefix }) {
  return {
    '62': {
      class_type: 'CLIPLoader',
      inputs: {
        clip_name: 'DesktopShared\\qwen_3_4b.safetensors',
        type: 'lumina2',
        device: 'default'
      }
    },
    '63': {
      class_type: 'VAELoader',
      inputs: {
        vae_name: 'DesktopShared\\ae.safetensors'
      }
    },
    '66': {
      class_type: 'UNETLoader',
      inputs: {
        unet_name: 'DesktopShared\\z_image_turbo_bf16.safetensors',
        weight_dtype: 'default'
      }
    },
    '69': {
      class_type: 'ModelSamplingAuraFlow',
      inputs: {
        model: ['66', 0],
        shift: 3
      }
    },
    '67': {
      class_type: 'CLIPTextEncode',
      inputs: {
        clip: ['62', 0],
        text: prompt
      }
    },
    '71': {
      class_type: 'CLIPTextEncode',
      inputs: {
        clip: ['62', 0],
        text: NEGATIVE
      }
    },
    '68': {
      class_type: 'EmptySD3LatentImage',
      inputs: {
        width,
        height,
        batch_size: 1
      }
    },
    '70': {
      class_type: 'KSampler',
      inputs: {
        model: ['69', 0],
        positive: ['67', 0],
        negative: ['71', 0],
        latent_image: ['68', 0],
        seed,
        steps: 8,
        cfg: 1,
        sampler_name: 'res_multistep',
        scheduler: 'simple',
        denoise: 1
      }
    },
    '65': {
      class_type: 'VAEDecode',
      inputs: {
        samples: ['70', 0],
        vae: ['63', 0]
      }
    },
    '9': {
      class_type: 'SaveImage',
      inputs: {
        images: ['65', 0],
        filename_prefix: prefix
      }
    }
  };
}

async function waitForComfy(timeoutMs = 120000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(`${COMFY_URL}/system_stats`);
      if (res.ok) return true;
    } catch (_) {
      // still booting
    }
    await new Promise((r) => setTimeout(r, 1500));
  }
  throw new Error('ComfyUI did not become ready within timeout.');
}

async function generateOne(item) {
  const name = path.basename(item.out, '.png');
  const workflow = buildWorkflow({
    prompt: item.prompt,
    width: item.width,
    height: item.height,
    seed: item.seed,
    prefix: `vampir_${name}`
  });

  const queueRes = await fetch(`${COMFY_URL}/prompt`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt: workflow })
  });
  if (!queueRes.ok) {
    throw new Error(`Queue failed for ${name}: ${queueRes.status} ${await queueRes.text()}`);
  }
  const { prompt_id } = await queueRes.json();

  // Poll history until finished
  const start = Date.now();
  while (Date.now() - start < 240000) {
    await new Promise((r) => setTimeout(r, 1200));
    const histRes = await fetch(`${COMFY_URL}/history/${prompt_id}`);
    if (!histRes.ok) continue;
    const hist = await histRes.json();
    const record = hist[prompt_id];
    if (!record) continue;
    if (record.status?.status_str === 'error') {
      throw new Error(`ComfyUI error generating ${name}: ${JSON.stringify(record.status)}`);
    }
    const imgs = record.outputs?.['9']?.images;
    if (imgs && imgs.length > 0) {
      const img = imgs[0];
      const viewUrl = `${COMFY_URL}/view?filename=${encodeURIComponent(img.filename)}&subfolder=${encodeURIComponent(img.subfolder || '')}&type=${encodeURIComponent(img.type || 'output')}`;
      const fileRes = await fetch(viewUrl);
      if (!fileRes.ok) throw new Error(`Failed downloading ${name}`);
      const buf = Buffer.from(await fileRes.arrayBuffer());
      fs.writeFileSync(item.out, buf);
      const kb = Math.round(buf.length / 1024);
      console.log(`[OK] ${path.relative(ASSETS_DIR, item.out)} (${kb} KB) in ${Math.round((Date.now() - start) / 1000)}s`);
      return;
    }
  }
  throw new Error(`Timed out generating ${name}`);
}

(async () => {
  console.log('Waiting for ComfyUI at http://127.0.0.1:8188 ...');
  await waitForComfy();
  console.log(`ComfyUI is READY! Generating ${ASSETS.length} Vampir gothic artworks...`);
  for (const item of ASSETS) {
    if (fs.existsSync(item.out) && fs.statSync(item.out).size > 5000 && !process.argv.includes('--force')) {
      console.log(`[SKIP] ${path.relative(ASSETS_DIR, item.out)} already exists`);
      continue;
    }
    await generateOne(item);
  }
  console.log(`ALL ${ASSETS.length} ARTWORKS READY!`);
})().catch((err) => {
  console.error('ASSET GENERATION FAILED:', err.message);
  process.exit(1);
});
