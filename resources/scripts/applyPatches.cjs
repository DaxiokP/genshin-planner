const fs = require('fs');
const path = require('path');
const https = require('https');

const patchesPath = path.join(__dirname, '../../src/maps/patches.json');
if (!fs.existsSync(patchesPath)) {
  console.log('⚠️ No patches.json found. Skipping patch application.');
  process.exit(0);
}

const patches = JSON.parse(fs.readFileSync(patchesPath, 'utf8'));

// 1. Merge Characters
const charMapPath = path.join(__dirname, '../../src/maps/characterMap.json');
if (fs.existsSync(charMapPath) && patches.characters) {
  const charMap = JSON.parse(fs.readFileSync(charMapPath, 'utf8'));
  Object.assign(charMap, patches.characters);
  fs.writeFileSync(charMapPath, JSON.stringify(charMap, null, 2));
  console.log(`Merged ${Object.keys(patches.characters).length} characters into characterMap.json.`);
}

// 2. Merge Character Requirements
const charReqsPath = path.join(__dirname, '../../src/maps/characterRequirementsMap.json');
if (fs.existsSync(charReqsPath) && patches.characterRequirements) {
  const charReqs = JSON.parse(fs.readFileSync(charReqsPath, 'utf8'));
  Object.assign(charReqs, patches.characterRequirements);
  fs.writeFileSync(charReqsPath, JSON.stringify(charReqs, null, 2));
  console.log(`Merged ${Object.keys(patches.characterRequirements).length} character requirements into characterRequirementsMap.json.`);
}

// 3. Merge Weapons (with stats scaling copy)
const weaponMapPath = path.join(__dirname, '../../src/maps/weaponMap.json');
if (fs.existsSync(weaponMapPath) && patches.weapons) {
  const weaponMap = JSON.parse(fs.readFileSync(weaponMapPath, 'utf8'));
  
  const refWeaponKey = 'MistsplitterReforged';
  const refWeapon = weaponMap[refWeaponKey];
  
  Object.keys(patches.weapons).forEach(wepKey => {
    const patchedWeapon = { ...patches.weapons[wepKey] };
    if ((!patchedWeapon.stats || Object.keys(patchedWeapon.stats).length === 0) && refWeapon) {
      patchedWeapon.stats = refWeapon.stats;
      console.log(`Copied stats scaling from ${refWeaponKey} to patched weapon ${patchedWeapon.name}.`);
    }
    weaponMap[wepKey] = patchedWeapon;
  });
  
  fs.writeFileSync(weaponMapPath, JSON.stringify(weaponMap, null, 2));
  console.log(`Merged ${Object.keys(patches.weapons).length} weapons into weaponMap.json.`);
}

// 4. Merge Weapon Requirements
const weaponReqsPath = path.join(__dirname, '../../src/maps/weaponRequirementsMap.json');
if (fs.existsSync(weaponReqsPath) && patches.weaponRequirements) {
  const weaponReqs = JSON.parse(fs.readFileSync(weaponReqsPath, 'utf8'));
  Object.assign(weaponReqs, patches.weaponRequirements);
  fs.writeFileSync(weaponReqsPath, JSON.stringify(weaponReqs, null, 2));
  console.log(`Merged ${Object.keys(patches.weaponRequirements).length} weapon requirements into weaponRequirementsMap.json.`);
}

// 5. Merge Materials
const materialMapPath = path.join(__dirname, '../../src/maps/materialMap.json');
if (fs.existsSync(materialMapPath) && patches.materials) {
  const materialMap = JSON.parse(fs.readFileSync(materialMapPath, 'utf8'));
  Object.assign(materialMap, patches.materials);
  fs.writeFileSync(materialMapPath, JSON.stringify(materialMap, null, 2));
  console.log(`Merged ${Object.keys(patches.materials).length} materials into materialMap.json.`);
}

// 6. Merge Artifacts
const artifactMapPath = path.join(__dirname, '../../src/maps/artifactMap.json');
if (fs.existsSync(artifactMapPath) && patches.artifacts) {
  const artifactMap = JSON.parse(fs.readFileSync(artifactMapPath, 'utf8'));
  Object.assign(artifactMap, patches.artifacts);
  fs.writeFileSync(artifactMapPath, JSON.stringify(artifactMap, null, 2));
  console.log(`Merged ${Object.keys(patches.artifacts).length} artifacts into artifactMap.json.`);
}

// 7. Merge Boss Mappings
const bossMappingsPath = path.join(__dirname, '../../src/maps/bossMappings.json');
if (fs.existsSync(bossMappingsPath) && patches.bossMappings) {
  const bossMappings = JSON.parse(fs.readFileSync(bossMappingsPath, 'utf8'));
  Object.assign(bossMappings, patches.bossMappings);
  fs.writeFileSync(bossMappingsPath, JSON.stringify(bossMappings, null, 2));
  console.log(`Merged ${Object.keys(patches.bossMappings).length} boss mappings into bossMappings.json.`);
}


// Helper to download image
const downloadImage = (url, dest) => {
  return new Promise((resolve, reject) => {
    const file = fs.createWriteStream(dest);
    const req = https.get(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/115.0.0.0 Safari/537.36'
      }
    }, (response) => {
      if (response.statusCode >= 300 && response.statusCode < 400 && response.headers.location) {
        file.close();
        fs.unlink(dest, () => {});
        downloadImage(response.headers.location, dest).then(resolve).catch(reject);
        return;
      }
      if (response.statusCode !== 200) {
        file.close();
        fs.unlink(dest, () => {});
        reject(new Error(`Status ${response.statusCode}`));
      } else {
        response.pipe(file);
        file.on('finish', () => file.close(resolve));
      }
    });
    req.on('error', (err) => {
      file.close();
      fs.unlink(dest, () => {});
      reject(err);
    });
    req.setTimeout(15000, () => {
      req.destroy();
      file.close();
      fs.unlink(dest, () => {});
      reject(new Error('Timeout'));
    });
  });
};

const isPlaceholder = (filePath, fallbackPath) => {
  if (!fs.existsSync(filePath) || !fs.existsSync(fallbackPath)) return false;
  return fs.statSync(filePath).size === fs.statSync(fallbackPath).size;
};

const isValid = (filePath, fallbackPath) => {
  if (!fs.existsSync(filePath)) return false;
  if (fs.statSync(filePath).size <= 500) return false;
  if (fallbackPath && isPlaceholder(filePath, fallbackPath)) return false;
  return true;
};

// Asset Download Jobs
const assetJobs = [
  {
    url: 'https://static.wikia.nocookie.net/gensin-impact/images/c/c8/Sandrone_Icon.png/revision/latest/scale-to-width-down/256',
    dest: 'public/characters/Sandrone.png',
    fallback: 'public/characters/Shenhe.png'
  },
  {
    url: 'https://static.wikia.nocookie.net/gensin-impact/images/4/41/Sandrone_Wish.png/revision/latest/scale-to-width-down/1024',
    dest: 'public/splash_arts/Sandrone.png',
    fallback: 'public/splash_arts/Shenhe.png'
  },
  {
    url: 'https://static.wikia.nocookie.net/gensin-impact/images/4/4d/Namecard_Background_Sandrone_Tea_Break.png/revision/latest/scale-to-width-down/512',
    dest: 'public/namecards/Sandrone.png',
    fallback: 'public/namecards/Shenhe.png'
  },
  {
    url: 'https://static.wikia.nocookie.net/gensin-impact/images/c/c4/Weapon_A_Teaspoon_of_Transcendence.png/revision/latest/scale-to-width-down/256',
    dest: 'public/weapons/Claymore_Transcendence.png',
    fallback: 'public/weapons/Claymore_Aniki.png'
  },
  {
    url: 'https://static.wikia.nocookie.net/gensin-impact/images/5/50/Item_Madman%27s_Restraint.png/revision/latest/scale-to-width-down/256',
    dest: 'public/icons/113082.png',
    fallback: 'public/icons/112122.png'
  },
  {
    url: 'https://static.wikia.nocookie.net/gensin-impact/images/b/b4/Item_Fractured_Lunar_Iron.png/revision/latest/scale-to-width-down/256',
    dest: 'public/icons/112995.png',
    fallback: 'public/icons/112122.png'
  },
  {
    url: 'https://static.wikia.nocookie.net/gensin-impact/images/b/b4/Item_Depleted_Lunar_Iron.png/revision/latest/scale-to-width-down/256',
    dest: 'public/icons/112996.png',
    fallback: 'public/icons/112123.png'
  },
  {
    url: 'https://static.wikia.nocookie.net/gensin-impact/images/a/ad/Item_Unblemished_Lunar_Iron.png/revision/latest/scale-to-width-down/256',
    dest: 'public/icons/112997.png',
    fallback: 'public/icons/112124.png'
  },
  // 7.0 Real Weapons Yatta Assets
  { url: 'https://gi.yatta.moe/assets/UI/UI_EquipIcon_Sword_Swanlake.png', dest: 'public/weapons/Sword_Swanlake.png', fallback: 'public/weapons/Sword_Estoc.png' },
  { url: 'https://gi.yatta.moe/assets/UI/UI_EquipIcon_Sword_SerpentTooth.png', dest: 'public/weapons/Sword_SerpentTooth.png', fallback: 'public/weapons/Sword_Estoc.png' },
  { url: 'https://gi.yatta.moe/assets/UI/UI_EquipIcon_Claymore_EscapeWheel.png', dest: 'public/weapons/Claymore_EscapeWheel.png', fallback: 'public/weapons/Claymore_Aniki.png' },
  { url: 'https://gi.yatta.moe/assets/UI/UI_EquipIcon_Catalyst_SandMemoria.png', dest: 'public/weapons/Catalyst_SandMemoria.png', fallback: 'public/weapons/Catalyst_Apprentice.png' },
  { url: 'https://gi.yatta.moe/assets/UI/UI_EquipIcon_Pole_FaesCrystalle.png', dest: 'public/weapons/Pole_FaesCrystalle.png', fallback: 'public/weapons/Pole_Gladiator.png' },
  { url: 'https://gi.yatta.moe/assets/UI/UI_EquipIcon_Bow_ShatteredMirror.png', dest: 'public/weapons/Bow_ShatteredMirror.png', fallback: 'public/weapons/Bow_Hunters.png' },
  // 7.0 Blacksmith Craftable 4* Weapons
  { url: 'https://gi.yatta.moe/assets/UI/UI_EquipIcon_Bow_GlintstoneBow.png', dest: 'public/weapons/Bow_GlintstoneBow.png', fallback: 'public/weapons/Bow_Hunters.png' },
  { url: 'https://gi.yatta.moe/assets/UI/UI_EquipIcon_Catalyst_GlintstoneCatalyst.png', dest: 'public/weapons/Catalyst_GlintstoneCatalyst.png', fallback: 'public/weapons/Catalyst_Apprentice.png' },
  { url: 'https://gi.yatta.moe/assets/UI/UI_EquipIcon_Pole_GlintstonePolearm.png', dest: 'public/weapons/Pole_GlintstonePolearm.png', fallback: 'public/weapons/Pole_Gladiator.png' },
  { url: 'https://gi.yatta.moe/assets/UI/UI_EquipIcon_Sword_GlintstoneSword.png', dest: 'public/weapons/Sword_GlintstoneSword.png', fallback: 'public/weapons/Sword_Estoc.png' },
  { url: 'https://gi.yatta.moe/assets/UI/UI_EquipIcon_Claymore_GlintstoneClaymore.png', dest: 'public/weapons/Claymore_GlintstoneClaymore.png', fallback: 'public/weapons/Claymore_Aniki.png' },
  // 7.0 & Il Dottore Real Materials Yatta Assets
  { url: 'https://gi.yatta.moe/assets/UI/UI_ItemIcon_101275.png', dest: 'public/icons/101275.png', fallback: 'public/icons/100021.png' },
  { url: 'https://gi.yatta.moe/assets/UI/UI_ItemIcon_101276.png', dest: 'public/icons/101276.png', fallback: 'public/icons/100021.png' },
  { url: 'https://gi.yatta.moe/assets/UI/UI_ItemIcon_101277.png', dest: 'public/icons/101277.png', fallback: 'public/icons/100021.png' },
  { url: 'https://gi.yatta.moe/assets/UI/UI_ItemIcon_101279.png', dest: 'public/icons/101279.png', fallback: 'public/icons/100021.png' },
  { url: 'https://gi.yatta.moe/assets/UI/UI_ItemIcon_101282.png', dest: 'public/icons/101282.png', fallback: 'public/icons/100021.png' },
  { url: 'https://gi.yatta.moe/assets/UI/UI_ItemIcon_112146.png', dest: 'public/icons/112146.png', fallback: 'public/icons/112001.png' },
  { url: 'https://gi.yatta.moe/assets/UI/UI_ItemIcon_112147.png', dest: 'public/icons/112147.png', fallback: 'public/icons/112002.png' },
  { url: 'https://gi.yatta.moe/assets/UI/UI_ItemIcon_112148.png', dest: 'public/icons/112148.png', fallback: 'public/icons/112003.png' },
  { url: 'https://gi.yatta.moe/assets/UI/UI_ItemIcon_112149.png', dest: 'public/icons/112149.png', fallback: 'public/icons/112001.png' },
  { url: 'https://gi.yatta.moe/assets/UI/UI_ItemIcon_112150.png', dest: 'public/icons/112150.png', fallback: 'public/icons/112002.png' },
  { url: 'https://gi.yatta.moe/assets/UI/UI_ItemIcon_112151.png', dest: 'public/icons/112151.png', fallback: 'public/icons/112003.png' },
  { url: 'https://gi.yatta.moe/assets/UI/UI_ItemIcon_112152.png', dest: 'public/icons/112152.png', fallback: 'public/icons/112003.png' },
  { url: 'https://gi.yatta.moe/assets/UI/UI_ItemIcon_112153.png', dest: 'public/icons/112153.png', fallback: 'public/icons/112002.png' },
  { url: 'https://gi.yatta.moe/assets/UI/UI_ItemIcon_112154.png', dest: 'public/icons/112154.png', fallback: 'public/icons/112001.png' },
  { url: 'https://gi.yatta.moe/assets/UI/UI_ItemIcon_112155.png', dest: 'public/icons/112155.png', fallback: 'public/icons/112003.png' },
  { url: 'https://gi.yatta.moe/assets/UI/UI_ItemIcon_112156.png', dest: 'public/icons/112156.png', fallback: 'public/icons/112002.png' },
  { url: 'https://gi.yatta.moe/assets/UI/UI_ItemIcon_112157.png', dest: 'public/icons/112157.png', fallback: 'public/icons/112001.png' },
  { url: 'https://gi.yatta.moe/assets/UI/UI_ItemIcon_113081.png', dest: 'public/icons/113081.png', fallback: 'public/icons/112122.png' },
  { url: 'https://gi.yatta.moe/assets/UI/UI_ItemIcon_113082.png', dest: 'public/icons/113082.png', fallback: 'public/icons/112122.png' },
  { url: 'https://gi.yatta.moe/assets/UI/UI_ItemIcon_113083.png', dest: 'public/icons/113083.png', fallback: 'public/icons/112122.png' },
  { url: 'https://gi.yatta.moe/assets/UI/UI_ItemIcon_113087.png', dest: 'public/icons/113087.png', fallback: 'public/icons/112122.png' },
  { url: 'https://gi.yatta.moe/assets/UI/UI_ItemIcon_113088.png', dest: 'public/icons/113088.png', fallback: 'public/icons/112122.png' },
  { url: 'https://gi.yatta.moe/assets/UI/UI_ItemIcon_113089.png', dest: 'public/icons/113089.png', fallback: 'public/icons/112122.png' },
  { url: 'https://gi.yatta.moe/assets/UI/UI_ItemIcon_113090.png', dest: 'public/icons/113090.png', fallback: 'public/icons/113001.png' },
  { url: 'https://gi.yatta.moe/assets/UI/UI_ItemIcon_113091.png', dest: 'public/icons/113091.png', fallback: 'public/icons/113001.png' },
  { url: 'https://gi.yatta.moe/assets/UI/UI_ItemIcon_104365.png', dest: 'public/icons/104365.png', fallback: 'public/icons/104301.png' },
  { url: 'https://gi.yatta.moe/assets/UI/UI_ItemIcon_104366.png', dest: 'public/icons/104366.png', fallback: 'public/icons/104302.png' },
  { url: 'https://gi.yatta.moe/assets/UI/UI_ItemIcon_104367.png', dest: 'public/icons/104367.png', fallback: 'public/icons/104303.png' },
  { url: 'https://gi.yatta.moe/assets/UI/UI_ItemIcon_104368.png', dest: 'public/icons/104368.png', fallback: 'public/icons/104301.png' },
  { url: 'https://gi.yatta.moe/assets/UI/UI_ItemIcon_104369.png', dest: 'public/icons/104369.png', fallback: 'public/icons/104302.png' },
  { url: 'https://gi.yatta.moe/assets/UI/UI_ItemIcon_104370.png', dest: 'public/icons/104370.png', fallback: 'public/icons/104303.png' },
  { url: 'https://gi.yatta.moe/assets/UI/UI_ItemIcon_104371.png', dest: 'public/icons/104371.png', fallback: 'public/icons/104301.png' },
  { url: 'https://gi.yatta.moe/assets/UI/UI_ItemIcon_104372.png', dest: 'public/icons/104372.png', fallback: 'public/icons/104302.png' },
  { url: 'https://gi.yatta.moe/assets/UI/UI_ItemIcon_104373.png', dest: 'public/icons/104373.png', fallback: 'public/icons/104303.png' },
  // 7.0 Weapon Domain Materials
  { url: 'https://gi.yatta.moe/assets/UI/UI_ItemIcon_114085.png', dest: 'public/icons/114085.png', fallback: 'public/icons/114001.png' },
  { url: 'https://gi.yatta.moe/assets/UI/UI_ItemIcon_114086.png', dest: 'public/icons/114086.png', fallback: 'public/icons/114002.png' },
  { url: 'https://gi.yatta.moe/assets/UI/UI_ItemIcon_114087.png', dest: 'public/icons/114087.png', fallback: 'public/icons/114003.png' },
  { url: 'https://gi.yatta.moe/assets/UI/UI_ItemIcon_114088.png', dest: 'public/icons/114088.png', fallback: 'public/icons/114004.png' },
  { url: 'https://gi.yatta.moe/assets/UI/UI_ItemIcon_114089.png', dest: 'public/icons/114089.png', fallback: 'public/icons/114001.png' },
  { url: 'https://gi.yatta.moe/assets/UI/UI_ItemIcon_114090.png', dest: 'public/icons/114090.png', fallback: 'public/icons/114002.png' },
  { url: 'https://gi.yatta.moe/assets/UI/UI_ItemIcon_114091.png', dest: 'public/icons/114091.png', fallback: 'public/icons/114003.png' },
  { url: 'https://gi.yatta.moe/assets/UI/UI_ItemIcon_114092.png', dest: 'public/icons/114092.png', fallback: 'public/icons/114004.png' },
  { url: 'https://gi.yatta.moe/assets/UI/UI_ItemIcon_114093.png', dest: 'public/icons/114093.png', fallback: 'public/icons/114001.png' },
  { url: 'https://gi.yatta.moe/assets/UI/UI_ItemIcon_114094.png', dest: 'public/icons/114094.png', fallback: 'public/icons/114002.png' },
  { url: 'https://gi.yatta.moe/assets/UI/UI_ItemIcon_114095.png', dest: 'public/icons/114095.png', fallback: 'public/icons/114003.png' },
  { url: 'https://gi.yatta.moe/assets/UI/UI_ItemIcon_114096.png', dest: 'public/icons/114096.png', fallback: 'public/icons/114004.png' },
  // 7.1 Characters & Namecards & Splash Arts
  { url: 'https://gi.yatta.moe/assets/UI/UI_AvatarIcon_Vesna.png', dest: 'public/characters/Vesna.png', fallback: 'public/characters/Shenhe.png' },
  { url: 'https://gi.yatta.moe/assets/UI/UI_AvatarIcon_Vodyanitsa.png', dest: 'public/characters/Vodyanitsa.png', fallback: 'public/characters/Shenhe.png' },
  { url: 'https://gi.yatta.moe/assets/UI/UI_Gacha_AvatarImg_Vesna.png', dest: 'public/splash_arts/Vesna.png', fallback: 'public/splash_arts/Shenhe.png' },
  { url: 'https://gi.yatta.moe/assets/UI/UI_Gacha_AvatarImg_Vodyanitsa.png', dest: 'public/splash_arts/Vodyanitsa.png', fallback: 'public/splash_arts/Shenhe.png' },
  { url: 'https://gi.yatta.moe/assets/UI/namecard/UI_NameCardPic_Vesna_P.png', dest: 'public/namecards/Vesna.png', fallback: 'public/namecards/Shenhe.png' },
  { url: 'https://gi.yatta.moe/assets/UI/namecard/UI_NameCardPic_Vodyanitsa_P.png', dest: 'public/namecards/Vodyanitsa.png', fallback: 'public/namecards/Shenhe.png' },
  // 7.1 Weapons
  { url: 'https://gi.yatta.moe/assets/UI/UI_EquipIcon_Sword_Samosvist.png', dest: 'public/weapons/Sword_Samosvist.png', fallback: 'public/weapons/Sword_Estoc.png' },
  { url: 'https://gi.yatta.moe/assets/UI/UI_EquipIcon_Catalyst_Bludnye.png', dest: 'public/weapons/Catalyst_Bludnye.png', fallback: 'public/weapons/Catalyst_Apprentice.png' },
  { url: 'https://gi.yatta.moe/assets/UI/UI_EquipIcon_Sword_SpikedStake.png', dest: 'public/weapons/Sword_SpikedStake.png', fallback: 'public/weapons/Sword_Estoc.png' },
  { url: 'https://gi.yatta.moe/assets/UI/UI_EquipIcon_Sword_Fajian.png', dest: 'public/weapons/Sword_Fajian.png', fallback: 'public/weapons/Sword_Estoc.png' },
  { url: 'https://gi.yatta.moe/assets/UI/UI_EquipIcon_Catalyst_FrostScepter.png', dest: 'public/weapons/Catalyst_FrostScepter.png', fallback: 'public/weapons/Catalyst_Apprentice.png' },
  { url: 'https://gi.yatta.moe/assets/UI/UI_EquipIcon_Bow_Windtalker.png', dest: 'public/weapons/Bow_Windtalker.png', fallback: 'public/weapons/Bow_Hunters.png' },
  // 7.1 Materials
  { url: 'https://gi.yatta.moe/assets/UI/UI_ItemIcon_113092.png', dest: 'public/icons/113092.png', fallback: 'public/icons/113001.png' },
  { url: 'https://gi.yatta.moe/assets/UI/UI_ItemIcon_113063.png', dest: 'public/icons/113063.png', fallback: 'public/icons/113005.png' },
  // 7.2 Characters & Namecards & Splash Arts
  { url: 'https://gi.yatta.moe/assets/UI/UI_AvatarIcon_Mitya.png', dest: 'public/characters/Mitya.png', fallback: 'public/characters/Shenhe.png' },
  { url: 'https://gi.yatta.moe/assets/UI/UI_AvatarIcon_Valeriy.png', dest: 'public/characters/Valeriy.png', fallback: 'public/characters/Keqing.png' },
  { url: 'https://gi.yatta.moe/assets/UI/UI_Gacha_AvatarImg_Mitya.png', dest: 'public/splash_arts/Mitya.png', fallback: 'public/splash_arts/Shenhe.png' },
  { url: 'https://gi.yatta.moe/assets/UI/UI_Gacha_AvatarImg_Valeriy.png', dest: 'public/splash_arts/Valeriy.png', fallback: 'public/splash_arts/Keqing.png' },
  { url: 'https://gi.yatta.moe/assets/UI/namecard/UI_NameCardPic_Mitya_P.png', dest: 'public/namecards/Mitya.png', fallback: 'public/namecards/Shenhe.png' },
  { url: 'https://gi.yatta.moe/assets/UI/namecard/UI_NameCardPic_Valeriy_P.png', dest: 'public/namecards/Valeriy.png', fallback: 'public/namecards/Keqing.png' },
  // 7.2 Weapons
  { url: 'https://gi.yatta.moe/assets/UI/UI_EquipIcon_Catalyst_Chernaya.png', dest: 'public/weapons/Catalyst_Chernaya.png', fallback: 'public/weapons/Catalyst_Apprentice.png' },
  // 7.2 Materials
  { url: 'https://gi.yatta.moe/assets/UI/UI_ItemIcon_101273.png', dest: 'public/icons/101273.png', fallback: 'public/icons/100021.png' },
  { url: 'https://gi.yatta.moe/assets/UI/UI_ItemIcon_101274.png', dest: 'public/icons/101274.png', fallback: 'public/icons/100021.png' },
  { url: 'https://gi.yatta.moe/assets/UI/UI_ItemIcon_113093.png', dest: 'public/icons/113093.png', fallback: 'public/icons/113001.png' },
  { url: 'https://gi.yatta.moe/assets/UI/UI_ItemIcon_112158.png', dest: 'public/icons/112158.png', fallback: 'public/icons/112001.png' },
  { url: 'https://gi.yatta.moe/assets/UI/UI_ItemIcon_112159.png', dest: 'public/icons/112159.png', fallback: 'public/icons/112002.png' },
  { url: 'https://gi.yatta.moe/assets/UI/UI_ItemIcon_112160.png', dest: 'public/icons/112160.png', fallback: 'public/icons/112003.png' },
  // 7.3 Characters & Namecards & Splash Arts
  { url: 'https://gi.yatta.moe/assets/UI/UI_AvatarIcon_Anastasya.png', dest: 'public/characters/Anastasya.png', fallback: 'public/characters/Shenhe.png' },
  { url: 'https://gi.yatta.moe/assets/UI/UI_AvatarIcon_Danica.png', dest: 'public/characters/Danica.png', fallback: 'public/characters/Keqing.png' },
  { url: 'https://gi.yatta.moe/assets/UI/UI_Gacha_AvatarImg_Anastasya.png', dest: 'public/splash_arts/Anastasya.png', fallback: 'public/splash_arts/Shenhe.png' },
  { url: 'https://gi.yatta.moe/assets/UI/UI_Gacha_AvatarImg_Danica.png', dest: 'public/splash_arts/Danica.png', fallback: 'public/splash_arts/Keqing.png' },
  { url: 'https://gi.yatta.moe/assets/UI/namecard/UI_NameCardPic_Anastasya_P.png', dest: 'public/namecards/Anastasya.png', fallback: 'public/namecards/Shenhe.png' },
  { url: 'https://gi.yatta.moe/assets/UI/namecard/UI_NameCardPic_Danica_P.png', dest: 'public/namecards/Danica.png', fallback: 'public/namecards/Keqing.png' },
  // 7.3 Weapons
  { url: 'https://gi.yatta.moe/assets/UI/UI_EquipIcon_Bow_Ullr.png', dest: 'public/weapons/Bow_Ullr.png', fallback: 'public/weapons/Bow_Hunters.png' },
  { url: 'https://gi.yatta.moe/assets/UI/UI_EquipIcon_Claymore_Anchor.png', dest: 'public/weapons/Claymore_Anchor.png', fallback: 'public/weapons/Claymore_Aniki.png' },
  { url: 'https://gi.yatta.moe/assets/UI/UI_EquipIcon_Claymore_NatlanEventVennessa.png', dest: 'public/weapons/Claymore_NatlanEventVennessa.png', fallback: 'public/weapons/Claymore_Aniki.png' },
  // 7.3 Materials
  { url: 'https://gi.yatta.moe/assets/UI/UI_ItemIcon_113094.png', dest: 'public/icons/113094.png', fallback: 'public/icons/112122.png' },
  { url: 'https://gi.yatta.moe/assets/UI/UI_ItemIcon_113095.png', dest: 'public/icons/113095.png', fallback: 'public/icons/112122.png' },
  { url: 'https://gi.yatta.moe/assets/UI/UI_ItemIcon_113096.png', dest: 'public/icons/113096.png', fallback: 'public/icons/112122.png' },
  { url: 'https://gi.yatta.moe/assets/UI/UI_ItemIcon_113097.png', dest: 'public/icons/113097.png', fallback: 'public/icons/113001.png' },
  // 7.3 Artifacts
  { url: 'https://gi.yatta.moe/assets/UI/reliquary/UI_RelicIcon_15049_4.png', dest: 'public/artifacts/UI_RelicIcon_15049_4.png', fallback: 'public/artifacts/UI_RelicIcon_15014_4.png' },
  { url: 'https://gi.yatta.moe/assets/UI/reliquary/UI_RelicIcon_15049_2.png', dest: 'public/artifacts/UI_RelicIcon_15049_2.png', fallback: 'public/artifacts/UI_RelicIcon_15014_2.png' },
  { url: 'https://gi.yatta.moe/assets/UI/reliquary/UI_RelicIcon_15049_5.png', dest: 'public/artifacts/UI_RelicIcon_15049_5.png', fallback: 'public/artifacts/UI_RelicIcon_15014_5.png' },
  { url: 'https://gi.yatta.moe/assets/UI/reliquary/UI_RelicIcon_15049_1.png', dest: 'public/artifacts/UI_RelicIcon_15049_1.png', fallback: 'public/artifacts/UI_RelicIcon_15014_1.png' },
  { url: 'https://gi.yatta.moe/assets/UI/reliquary/UI_RelicIcon_15049_3.png', dest: 'public/artifacts/UI_RelicIcon_15049_3.png', fallback: 'public/artifacts/UI_RelicIcon_15014_3.png' },
  { url: 'https://gi.yatta.moe/assets/UI/reliquary/UI_RelicIcon_15050_4.png', dest: 'public/artifacts/UI_RelicIcon_15050_4.png', fallback: 'public/artifacts/UI_RelicIcon_15014_4.png' },
  { url: 'https://gi.yatta.moe/assets/UI/reliquary/UI_RelicIcon_15050_2.png', dest: 'public/artifacts/UI_RelicIcon_15050_2.png', fallback: 'public/artifacts/UI_RelicIcon_15014_2.png' },
  { url: 'https://gi.yatta.moe/assets/UI/reliquary/UI_RelicIcon_15050_5.png', dest: 'public/artifacts/UI_RelicIcon_15050_5.png', fallback: 'public/artifacts/UI_RelicIcon_15014_5.png' },
  { url: 'https://gi.yatta.moe/assets/UI/reliquary/UI_RelicIcon_15050_1.png', dest: 'public/artifacts/UI_RelicIcon_15050_1.png', fallback: 'public/artifacts/UI_RelicIcon_15014_1.png' },
  { url: 'https://gi.yatta.moe/assets/UI/reliquary/UI_RelicIcon_15050_3.png', dest: 'public/artifacts/UI_RelicIcon_15050_3.png', fallback: 'public/artifacts/UI_RelicIcon_15014_3.png' }
];

// Artifact Relics
const artifactFallbackMap = {
  flower: 'public/artifacts/UI_RelicIcon_15014_4.png',
  plume: 'public/artifacts/UI_RelicIcon_15014_2.png',
  sands: 'public/artifacts/UI_RelicIcon_15014_5.png',
  goblet: 'public/artifacts/UI_RelicIcon_15014_1.png',
  circlet: 'public/artifacts/UI_RelicIcon_15014_3.png'
};

async function processAssets() {
  console.log('\n🌐 Processing patch assets...');
  
  for (const job of assetJobs) {
    const destPath = path.join(__dirname, '../../', job.dest);
    const fallbackPath = path.join(__dirname, '../../', job.fallback);
    const destDir = path.dirname(destPath);
    
    if (!fs.existsSync(destDir)) {
      fs.mkdirSync(destDir, { recursive: true });
    }

    if (isValid(destPath, fallbackPath)) {
      continue;
    }

    // Try to download if URL provided
    if (job.url && job.url.startsWith('http')) {
      try {
        console.log(`  Downloading ${job.dest}...`);
        await downloadImage(job.url, destPath);
        if (isValid(destPath, fallbackPath)) {
          console.log(`    ✓ Success!`);
          continue;
        }
      } catch (e) {
        console.log(`    ✗ Failed download: ${e.message}`);
      }
    }

    // Fallback copy if download failed or destination file is invalid/empty
    if (!isValid(destPath, fallbackPath) && fallbackPath && fs.existsSync(fallbackPath)) {
      try {
        if (fs.existsSync(destPath)) try { fs.unlinkSync(destPath); } catch {}
        fs.copyFileSync(fallbackPath, destPath);
        console.log(`    ✓ Copied fallback placeholder: ${job.fallback} -> ${job.dest}`);
      } catch (err) {
        console.error(`    ✗ Fallback copy failed:`, err.message);
      }
    }
  }

  // Artifact fallbacks if BBS downloads failed
  if (patches.artifacts) {
    Object.values(patches.artifacts).forEach(art => {
      const slots = ['flower', 'plume', 'sands', 'goblet', 'circlet'];
      slots.forEach(slot => {
        const filenameKey = `filename_${slot}`;
        const filename = art.icons && art.icons[filenameKey];
        if (filename) {
          const destPath = path.join(__dirname, '../../public/artifacts', `${filename}.png`);
          if (!isValid(destPath)) {
            const fallbackPath = path.join(__dirname, '../../', artifactFallbackMap[slot]);
            if (fs.existsSync(fallbackPath)) {
              fs.copyFileSync(fallbackPath, destPath);
              console.log(`  ✓ Copied fallback artifact: ${artifactFallbackMap[slot]} -> public/artifacts/${filename}.png`);
            }
          }
        }
      });
    });
  }

  console.log('✅ Patches applied successfully.');
}

processAssets().catch(console.error);
