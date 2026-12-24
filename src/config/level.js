export const LEVEL = {
  playerSpawn: { x: 0, z: 17 },
  bounds: { minX: -12.5, maxX: 12.5, minZ: -40, maxZ: 20 },
  wallHeight: 4.6,
  wallThickness: 0.32,
  rooms: [
    { id: "spine", x: 0, z: -2, width: 6, depth: 42 },
    { id: "maintenance", x: -7.5, z: 8, width: 9, depth: 12 },
    { id: "archive", x: 7.5, z: 8, width: 9, depth: 12 },
    { id: "generator", x: -7.5, z: -9, width: 9, depth: 10 },
    { id: "observation", x: 7.5, z: -9, width: 9, depth: 10 },
    { id: "vestibule", x: 0, z: -26, width: 6, depth: 6 },
    { id: "surface-passage", x: 0, z: -34.5, width: 6, depth: 11 }
  ],
  doors: [
    { id: "maintenance-door", axis: "x", fixed: -3, at: 8, width: 2.2, rooms: ["spine", "maintenance"] },
    { id: "archive-door", axis: "x", fixed: 3, at: 8, width: 2.2, rooms: ["spine", "archive"] },
    { id: "generator-door", axis: "x", fixed: -3, at: -9, width: 2.2, rooms: ["spine", "generator"] },
    { id: "observation-door", axis: "x", fixed: 3, at: -9, width: 2.2, rooms: ["spine", "observation"] },
    { id: "exit-door", axis: "z", fixed: -23, at: 0, width: 2.6, rooms: ["spine", "vestibule"] },
    { id: "surface-door", axis: "z", fixed: -29, at: 0, width: 2.6, rooms: ["vestibule", "surface-passage"] }
  ],
  navigation: {
    nodes: [
      ["entry",0,17],["north",0,11],["mid",0,1],["south",0,-8],["exit",0,-20],
      ["maint",-7.5,8],["archive",7.5,8],["generator",-7.5,-9],["observation",7.5,-9],
      ["vestibule",0,-26],["surface",0,-34]
    ],
    edges: [
      ["entry","north"],["north","mid"],["mid","south"],["south","exit"],["exit","vestibule"],["vestibule","surface"],
      ["north","maint"],["north","archive"],["south","generator"],["south","observation"]
    ]
  }
};

export const OBJECTIVES = {
  collect: ["access-card", "ceramic-fuse"],
  relayOrder: ["bottom", "top", "middle"],
  exit: "exit-panel"
};
