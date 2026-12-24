export const LEVEL = {
  playerSpawn: { x: 0, z: 18 },
  bounds: { minX: -12, maxX: 12, minZ: -27, maxZ: 19 },
  wallHeight: 4.6,
  wallThickness: 0.32,
  rooms: [
    { id: "spine", name: "SERVICE CORRIDOR", x: 0, z: -2, width: 6, depth: 42 },
    { id: "maintenance", name: "MAINTENANCE", x: -7.5, z: 8, width: 9, depth: 12 },
    { id: "archive", name: "ARCHIVE", x: 7.5, z: 8, width: 9, depth: 12 },
    { id: "generator", name: "GENERATOR", x: -7.5, z: -9, width: 9, depth: 10 },
    { id: "observation", name: "OBSERVATION", x: 7.5, z: -9, width: 9, depth: 10 },
    { id: "vestibule", name: "EXIT VESTIBULE", x: 0, z: -22.5, width: 6, depth: 7 }
  ],
  doors: [
    { id: "maintenance-door", x: -3, z: 8, width: 2.2, axis: "x", connects: ["spine", "maintenance"] },
    { id: "archive-door", x: 3, z: 8, width: 2.2, axis: "x", connects: ["spine", "archive"] },
    { id: "generator-door", x: -3, z: -9, width: 2.2, axis: "x", connects: ["spine", "generator"] },
    { id: "observation-door", x: 3, z: -9, width: 2.2, axis: "x", connects: ["spine", "observation"] },
    { id: "exit-door", x: 0, z: -19, width: 2.6, axis: "z", connects: ["spine", "vestibule"] }
  ],
  navigation: {
    nodes: [
      ["entry",0,17],["north",0,11],["mid",0,1],["south",0,-8],["exit",0,-17],
      ["maint",-7.5,8],["archive",7.5,8],["generator",-7.5,-9],["observation",7.5,-9],["vestibule",0,-22]
    ],
    edges: [
      ["entry","north"],["north","mid"],["mid","south"],["south","exit"],["exit","vestibule"],
      ["north","maint"],["north","archive"],["south","generator"],["south","observation"]
    ]
  }
};

export const OBJECTIVES = {
  collect: ["access-card", "ceramic-fuse"],
  relayOrder: ["bottom", "top", "middle"],
  exit: "exit-panel"
};
