export type Shift = {
  name: string;
  start: string;
  end: string;
  activeDays: number[]; // 0=Sunday ... 6=Saturday
};

export type WorkCalendar = {
  shifts: Shift[];
  holidays: string[];
  mode: "standard" | "shifted"; // standard = tek vardiya, shifted = çoklu vardiya
};

export const defaultCalendar: WorkCalendar = {
  mode: "standard",
  shifts: [
    {
      name: "Gündüz",
      start: "08:00",
      end: "18:00",
      activeDays: [1, 2, 3, 4, 5],
    },
  ],
  holidays: [],
};
