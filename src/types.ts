export interface Member {
  id: string;
  name: string;
  department?: string;
  note?: string;
}

export interface Winner {
  id: string;
  drawTime: string;
  prizeName: string;
  memberId: string;
  memberName: string;
}

export interface Group {
  id: string;
  name: string;
  members: Member[];
}
