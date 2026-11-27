import * as THREE from 'three';

/**
 * 构建无需外部重型 HDR 文件的程序化博物馆柔光箱环境贴图（IBL）
 * 模拟顶部漫射天光、正面暖金侧逆轮廓光与暗场消光展柜反射
 */
export function createMuseumEnvironment(renderer: THREE.WebGLRenderer): THREE.Texture {
  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  pmremGenerator.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x0c0f14);

  // 顶部柔和漫射柔光箱（表现瓷器清漆高光与青铜顶部天光过渡）
  const topSoftbox = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 18),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 2.28, 2.08), side: THREE.DoubleSide })
  );
  topSoftbox.position.set(0, 12, 0);
  topSoftbox.rotation.x = Math.PI / 2;
  envScene.add(topSoftbox);

  // 右前主暖金轮廓灯带（唤醒吉金光泽与浮雕棱线）
  const warmKeyStrip = new THREE.Mesh(
    new THREE.PlaneGeometry(7, 14),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(2.8, 2.25, 1.65), side: THREE.DoubleSide })
  );
  warmKeyStrip.position.set(11, 4, 9);
  warmKeyStrip.lookAt(0, 1, 0);
  envScene.add(warmKeyStrip);

  // 左后冷青补光灯带（丰富绿锈暗部层次，避免死黑）
  const coolRimStrip = new THREE.Mesh(
    new THREE.PlaneGeometry(8, 13),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(1.05, 1.45, 1.75), side: THREE.DoubleSide })
  );
  coolRimStrip.position.set(-12, 5, -9);
  coolRimStrip.lookAt(0, 1, 0);
  envScene.add(coolRimStrip);

  // 正前方柔光漫反板
  const frontFill = new THREE.Mesh(
    new THREE.PlaneGeometry(12, 8),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(1.15, 1.12, 1.08), side: THREE.DoubleSide })
  );
  frontFill.position.set(-4, 2, 14);
  frontFill.lookAt(0, 1, 0);
  envScene.add(frontFill);

  // 地面微弱暖灰漫反射
  const floorBounce = new THREE.Mesh(
    new THREE.CircleGeometry(14, 32),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(0.28, 0.25, 0.22), side: THREE.DoubleSide })
  );
  floorBounce.position.set(0, -8, 0);
  floorBounce.rotation.x = -Math.PI / 2;
  envScene.add(floorBounce);

  const renderTarget = pmremGenerator.fromScene(envScene, 0.045);
  pmremGenerator.dispose();

  return renderTarget.texture;
}

/**
 * 创建东方消光玄石圆形展台与柔和径向接触阴影贴图
 */
export function createMuseumPedestal(): THREE.Group {
  const group = new THREE.Group();
  group.name = 'museum-pedestal';

  // 生成径向接触阴影贴图
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(256, 256, 18, 256, 256, 245);
  grad.addColorStop(0.0, 'rgba(0, 0, 0, 0.78)');
  grad.addColorStop(0.38, 'rgba(0, 0, 0, 0.45)');
  grad.addColorStop(0.72, 'rgba(0, 0, 0, 0.12)');
  grad.addColorStop(1.0, 'rgba(0, 0, 0, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  const shadowTex = new THREE.CanvasTexture(canvas);
  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(1.95, 1.95),
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.85
    })
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.001;
  group.add(shadowPlane);

  // 玄石展座顶盘
  const plinthGeo = new THREE.CylinderGeometry(1.06, 1.12, 0.075, 72);
  const plinthMat = new THREE.MeshStandardMaterial({
    color: 0x15181e,
    roughness: 0.72,
    metalness: 0.15,
    envMapIntensity: 0.55
  });
  const plinth = new THREE.Mesh(plinthGeo, plinthMat);
  plinth.position.y = -0.038;
  plinth.receiveShadow = true;
  group.add(plinth);

  // 泥金细镶边圈（宋式博古台座线脚）
  const ringGeo = new THREE.TorusGeometry(1.062, 0.0045, 12, 96);
  const ringMat = new THREE.MeshStandardMaterial({
    color: 0xc9a565,
    roughness: 0.35,
    metalness: 0.82,
    envMapIntensity: 1.1
  });
  const ring = new THREE.Mesh(ringGeo, ringMat);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = -0.002;
  group.add(ring);

  return group;
}
