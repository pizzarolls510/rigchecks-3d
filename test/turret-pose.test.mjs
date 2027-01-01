import assert from 'node:assert/strict';
import test from 'node:test';
import { Group, Vector3 } from '../dist/vendor/three/three.module.min.js';
import { bindTurret } from '../dist/lib/turret-pose.js';

function group(parent, name) {
  const node = new Group();
  node.name = name;
  parent?.add(node);
  return node;
}

function makeRig(name) {
  const root = group(null, 'TurretRoot');
  const base = group(root, 'TurretBase');
  const yaw = group(root, 'YawPivot');
  const housing = group(yaw, 'TurretHousing');
  const pitch = group(yaw, 'PitchPivot');
  const barrel = group(pitch, name);
  return { root, base, yaw, housing, pitch, barrel };
}

for (const name of ['TurretBarrels', 'TurretBarrel', 'TurretHead']) {
  test(name + ' turns with the housing, positive tilt raises the barrel, and the base stays still', () => {
    const { root, base, housing, barrel } = makeRig(name);
    const rig = bindTurret(root);
    const forward = name === 'TurretBarrels' ? new Vector3(0, 0, 1) : new Vector3(1, 0, 0);
    const up = new Vector3(0, 1, 0);
    const turned = forward.clone().applyAxisAngle(up, Math.PI / 2);
    rig.pose(90, 30);
    root.updateMatrixWorld();
    assert.ok(forward.clone().transformDirection(housing.matrixWorld).distanceTo(turned) < 1e-6);
    const direction = forward.clone().transformDirection(barrel.matrixWorld);
    assert.ok(Math.abs(direction.y - 0.5) < 1e-6);
    assert.ok(forward.clone().transformDirection(base.matrixWorld).equals(forward));
    assert.equal(rig.yaw, 90);
    assert.equal(rig.pitch, 30);
    rig.pose(-70, -35);
    root.updateMatrixWorld();
    assert.ok(forward.clone().transformDirection(barrel.matrixWorld).y < 0);
    assert.equal(rig.yaw, -70);
    assert.equal(rig.pitch, -35);
  });
}

test('absolute local rotations never accumulate and reset restores the imported pose', () => {
  const { root, yaw, pitch } = makeRig('TurretBarrels');
  yaw.rotateZ(0.22);
  pitch.rotateY(0.17);
  pitch.position.set(1, 2, 3);
  const y = yaw.quaternion.clone();
  const p = pitch.quaternion.clone();
  const rig = bindTurret(root);
  for (let i = 0; i < 100; i++) rig.pose(147, -19);
  assert.equal(rig.yaw, 147);
  assert.equal(rig.pitch, -19);
  rig.reset();
  assert.deepEqual(yaw.quaternion.toArray(), y.toArray());
  assert.deepEqual(pitch.quaternion.toArray(), p.toArray());
  assert.deepEqual(pitch.position.toArray(), [1, 2, 3]);
});

test('unrelated models and partial or disconnected rigs have no controls', () => {
  assert.equal(bindTurret(new Group()), null);
  const { root, pitch, barrel } = makeRig('UnrelatedMesh');
  assert.equal(bindTurret(root), null);
  barrel.name = 'TurretHead';
  root.add(pitch);
  assert.equal(bindTurret(root), null);
});
