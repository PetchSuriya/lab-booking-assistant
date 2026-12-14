export type RoomStatus = "available" | "occupied";
export type Room = { id: string; name: string; capacity: number; status: RoomStatus };
export const demoRooms: Room[] = [
  { id: "101", name: "ห้องแล็บ 101", capacity: 24, status: "available" },
  { id: "102", name: "ห้องแล็บ 102", capacity: 30, status: "occupied" },
  { id: "103", name: "ห้องแล็บ 103", capacity: 20, status: "available" },
  { id: "104", name: "ห้องแล็บ 104", capacity: 24, status: "available" },
  { id: "105", name: "ห้องแล็บ 105", capacity: 30, status: "occupied" },
  { id: "106", name: "ห้องแล็บ 106", capacity: 20, status: "available" },
];
export function roomPresentation(status: RoomStatus) {
  return status === "occupied"
    ? { label: "ไม่ว่าง", className: "room-occupied" }
    : { label: "ว่าง", className: "room-available" };
}
