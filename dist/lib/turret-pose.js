// Bind the rig before the mixer samples its first clip. The asset library can
// rename downloads, so use the mechanical hierarchy, never the file name.
export function bindTurret(root) {
  const yaw = root.getObjectByName("YawPivot");
  const pitch = yaw?.getObjectByName("PitchPivot");
  if (!pitch) return null;

  const twin = Boolean(pitch.getObjectByName("TurretBarrels"));
  if (!twin && !pitch.getObjectByName("TurretBarrel") && !pitch.getObjectByName("TurretHead")) {
    return null;
  }

  const yawRest = yaw.quaternion.clone();
  const pitchRest = pitch.quaternion.clone();
  const relative = yawRest.clone();
  const radians = Math.PI / 180;

  function degrees(node, rest, axis) {
    relative.copy(rest).invert().multiply(node.quaternion);
    const angle = 2 * Math.atan2(relative[axis], relative.w) / radians;
    return Math.round(((angle + 540) % 360) - 180);
  }

  function reset() {
    yaw.quaternion.copy(yawRest);
    pitch.quaternion.copy(pitchRest);
  }

  return {
    reset,
    get yaw() { return degrees(yaw, yawRest, "y"); },
    get pitch() { return twin ? -degrees(pitch, pitchRest, "x") : degrees(pitch, pitchRest, "z"); },
    pose(turn, tilt) {
      reset();
      yaw.rotateY(turn * radians);
      // Positive tilt always raises the muzzle. Twin barrels point down
      // with positive local X rotation, the other rigs rise around local Z.
      if (twin) pitch.rotateX(-tilt * radians);
      else pitch.rotateZ(tilt * radians);
    }
  };
}
