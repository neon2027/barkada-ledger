import * as THREE from 'three';

const route = [
    [-3.7, 1.9],
    [-2.65, 1.9],
    [-1.7, 1.5],
    [-1.38, 0.53],
    [-0.68, -0.04],
    [0.15, 0.34],
    [1.12, 0.55],
    [1.89, 0.22],
    [2.22, -0.78],
    [2.57, -1.71],
    [3.53, -2.05],
] as const;

const plots = [
    [-3.25, -1.9, 0.62, 0.72, 0.65],
    [-2.3, -1.96, 0.67, 0.95, 0.6],
    [-3.27, -0.86, 0.6, 0.42, 0.55],
    [-2.48, -0.63, 0.44, 0.65, 0.53],
    [-0.87, -1.95, 0.8, 0.62, 0.67],
    [0.37, -2.05, 0.49, 0.78, 0.62],
    [0.63, -1.23, 0.6, 0.43, 0.64],
    [1.42, -1.77, 0.58, 0.9, 0.73],
    [0.03, 1.55, 0.64, 0.42, 0.58],
    [0.87, 1.73, 0.52, 0.63, 0.6],
    [2.87, 1.12, 0.72, 0.63, 0.67],
    [3.4, 0.17, 0.52, 0.88, 0.61],
] as const;

const trees = [
    [-3.5, 0.39],
    [-3, 0.58],
    [-0.43, -1.12],
    [0.7, -0.58],
    [1.15, -0.79],
    [2.16, 1.64],
    [2.42, 2.06],
    [3.33, 2.02],
    [3.45, -0.87],
] as const;

function material(color: string) {
    return new THREE.MeshStandardMaterial({ color, roughness: 0.84 });
}

function box(
    parent: THREE.Object3D,
    surface: THREE.Material,
    width: number,
    height: number,
    depth: number,
    x: number,
    y: number,
    z: number,
) {
    const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(width, height, depth),
        surface,
    );
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
}

function ribbon(curve: THREE.CatmullRomCurve3, width: number, height: number) {
    const points = curve.getSpacedPoints(128);
    const geometry = new THREE.BufferGeometry();
    const positions: number[] = [];
    const indices: number[] = [];

    points.forEach((point, index) => {
        const tangent = curve.getTangentAt(index / 128);
        const x = tangent.z * width * 0.5;
        const z = -tangent.x * width * 0.5;
        positions.push(
            point.x + x,
            height,
            point.z + z,
            point.x - x,
            height,
            point.z - z,
        );
        const left = index * 2;
        if (index > 0) {
            indices.push(left - 2, left - 1, left, left - 1, left + 1, left);
        }
    });

    geometry.setAttribute(
        'position',
        new THREE.Float32BufferAttribute(positions, 3),
    );
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    return geometry;
}

function makeVehicle() {
    const vehicle = new THREE.Group();
    const paint = material('#eddb89');
    const windows = material('#315e56');
    const rubber = material('#121b19');
    const trim = material('#fff0aa');

    box(vehicle, paint, 0.54, 0.21, 0.91, 0, 0.2, 0);
    box(vehicle, windows, 0.44, 0.16, 0.46, 0, 0.375, -0.07);
    box(vehicle, trim, 0.45, 0.045, 0.48, 0, 0.466, -0.07);
    box(vehicle, trim, 0.38, 0.06, 0.14, 0, 0.28, 0.34);
    const wheelGeometry = new THREE.CylinderGeometry(0.106, 0.106, 0.089, 12);
    for (const x of [-0.255, 0.255]) {
        for (const z of [-0.28, 0.29]) {
            const wheel = new THREE.Mesh(wheelGeometry, rubber);
            wheel.rotation.z = Math.PI / 2;
            wheel.position.set(x, 0.12, z);
            wheel.castShadow = true;
            vehicle.add(wheel);
        }
    }

    return vehicle;
}

function addMarker(parent: THREE.Scene, point: THREE.Vector3, color: string) {
    const fill = material(color);
    const base = new THREE.Mesh(
        new THREE.RingGeometry(0.18, 0.25, 24),
        new THREE.MeshBasicMaterial({ color }),
    );
    base.rotation.x = -Math.PI / 2;
    base.position.set(point.x, 0.142, point.z);
    parent.add(base);

    const post = new THREE.Mesh(
        new THREE.CylinderGeometry(0.025, 0.025, 0.52, 12),
        fill,
    );
    post.position.set(point.x, 0.38, point.z);
    parent.add(post);

    const pin = new THREE.Mesh(new THREE.SphereGeometry(0.154, 20, 16), fill);
    pin.position.set(point.x, 0.7, point.z);
    pin.castShadow = true;
    parent.add(pin);
}

export function mountRouteIllustration(
    canvas: HTMLCanvasElement,
    host: HTMLDivElement,
) {
    const renderer = new THREE.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: true,
        powerPreference: 'low-power',
    });
    renderer.setClearColor(0x000000, 0);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-5, 5, 4, -4, 0.1, 40);
    const curve = new THREE.CatmullRomCurve3(
        route.map(([x, z]) => new THREE.Vector3(x, 0, z)),
    );
    const vehicle = makeVehicle();

    scene.add(new THREE.HemisphereLight('#d8f8db', '#173e36', 2.15));
    const sun = new THREE.DirectionalLight('#fff2c8', 2.6);
    sun.position.set(-4, 10, 5);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.left = -6;
    sun.shadow.camera.right = 6;
    sun.shadow.camera.top = 6;
    sun.shadow.camera.bottom = -6;
    sun.shadow.normalBias = 0.026;
    scene.add(sun);

    const platform = box(
        scene,
        material('#255449'),
        8.65,
        0.35,
        5.75,
        0,
        -0.095,
        0,
    );
    platform.castShadow = false;
    box(scene, material('#366658'), 8.48, 0.092, 5.56, 0, 0.071, 0).castShadow =
        false;

    const street = material('#31594d');
    for (const x of [-2.86, -1.54, -0.13, 1.22, 2.66]) {
        box(scene, street, 0.085, 0.012, 5.42, x, 0.115, 0).castShadow = false;
    }
    for (const z of [-1.58, -0.26, 1.19]) {
        box(scene, street, 8.34, 0.012, 0.085, 0, 0.115, z).castShadow = false;
    }

    const curbs = new THREE.Mesh(
        ribbon(curve, 0.82, 0.127),
        material('#6b8d75'),
    );
    const road = new THREE.Mesh(ribbon(curve, 0.7, 0.132), material('#173b34'));
    road.receiveShadow = true;
    const guidance = new THREE.Mesh(
        ribbon(curve, 0.047, 0.14),
        new THREE.MeshBasicMaterial({ color: '#d9f6a2' }),
    );
    scene.add(curbs, road, guidance, vehicle);

    const building = material('#8ea88e');
    const roof = material('#a9b99a');
    const tallRoof = material('#c6cdac');
    for (const [x, z, width, height, depth] of plots) {
        box(scene, building, width, height, depth, x, height / 2 + 0.12, z);
        box(
            scene,
            height > 0.7 ? tallRoof : roof,
            width + 0.025,
            0.06,
            depth + 0.025,
            x,
            height + 0.12,
            z,
        );
    }

    const foliage = material('#7ca97c');
    const trunk = material('#396858');
    const canopy = new THREE.IcosahedronGeometry(0.19, 1);
    for (const [index, [x, z]] of trees.entries()) {
        const height = 0.33 + 0.075 * (index % 3);
        box(scene, trunk, 0.045, height, 0.045, x, 0.11 + height / 2, z);
        const tree = new THREE.Mesh(canopy, foliage);
        tree.position.set(x, height + 0.13, z);
        tree.scale.y = 1.3;
        tree.castShadow = true;
        scene.add(tree);
    }

    addMarker(scene, curve.getPointAt(0), '#c3f391');
    addMarker(scene, curve.getPointAt(1), '#f4ce7f');

    let frame = 0;
    let previousTime = 0;
    let progress = 0.045;
    let contextLost = false;
    let disposed = false;

    function draw(time: number) {
        frame = 0;
        const bounds = host.getBoundingClientRect();
        if (
            disposed ||
            contextLost ||
            document.hidden ||
            bounds.bottom <= 0 ||
            bounds.top >= window.innerHeight ||
            !bounds.width ||
            !bounds.height
        ) {
            previousTime = 0;
            return;
        }

        const target = THREE.MathUtils.clamp(
            0.17 + (window.scrollY / Math.max(420, bounds.height + 110)) * 0.72,
            0.17,
            0.89,
        );
        const elapsed = previousTime
            ? Math.min((time - previousTime) / 1000, 0.05)
            : 1 / 60;
        previousTime = time;
        progress =
            Math.abs(progress - target) < 0.002
                ? target
                : THREE.MathUtils.damp(progress, target, 8, elapsed);

        const angle = 0.48 + progress * 0.38;
        camera.position.set(Math.sin(angle) * 11, 8.7, Math.cos(angle) * 11);
        camera.lookAt(0, 0, 0);
        vehicle.position.copy(curve.getPointAt(progress));
        vehicle.position.y = 0.143;
        const tangent = curve.getTangentAt(progress);
        vehicle.rotation.y = Math.atan2(tangent.x, tangent.z);
        renderer.render(scene, camera);
        host.dataset.routeRendered = 'true';

        if (progress !== target) {
            schedule();
        } else {
            previousTime = 0;
        }
    }

    function schedule() {
        if (!frame && !disposed && !contextLost) {
            frame = requestAnimationFrame(draw);
        }
    }

    function resize() {
        const { clientWidth: width, clientHeight: height } = host;
        if (!width || !height) {
            return;
        }

        const aspect = width / height;
        const halfHeight = Math.max(3.12, 4.68 / aspect);
        camera.left = -halfHeight * aspect;
        camera.right = halfHeight * aspect;
        camera.top = halfHeight;
        camera.bottom = -halfHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(width, height, false);
        schedule();
    }

    function showFallback() {
        contextLost = true;
        delete host.dataset.routeRendered;
    }

    function restore() {
        contextLost = false;
        schedule();
    }

    const observer = new ResizeObserver(resize);
    observer.observe(host);
    resize();
    window.addEventListener('scroll', schedule, { passive: true });
    document.addEventListener('visibilitychange', schedule);
    canvas.addEventListener('webglcontextlost', showFallback);
    canvas.addEventListener('webglcontextrestored', restore);

    return () => {
        disposed = true;
        cancelAnimationFrame(frame);
        observer.disconnect();
        window.removeEventListener('scroll', schedule);
        document.removeEventListener('visibilitychange', schedule);
        canvas.removeEventListener('webglcontextlost', showFallback);
        canvas.removeEventListener('webglcontextrestored', restore);
        const resources = new Set<THREE.BufferGeometry | THREE.Material>();
        scene.traverse((object) => {
            if (object instanceof THREE.Mesh) {
                resources.add(object.geometry);
                if (object.material instanceof THREE.Material) {
                    resources.add(object.material);
                }
            }
        });
        resources.forEach((resource) => resource.dispose());
        sun.shadow.dispose();
        renderer.dispose();
        delete host.dataset.routeRendered;
    };
}
