# Demo data scenarios (SYNTHETIC) – input for TD-86

Written by Gemini (TD-98 part 1), checked by Claude. Invented teams and players only; nothing here comes from GRID data.
Teams: Blue Demo vs Red Demo. Players: Blue/Red Top, Jungle, Mid, Bot, Support. Gold diff = Blue − Red.
Generator note (Claude): interpolate gold between the minute values (samples every 5–10 s with small noise from a fixed seed) and add the gold jumps after the listed kills/objectives so the detector sees realistic swings.

## Series A – "Stomp" (1 game, 27:00, Blue wins)
Gold diff per minute 0–27: 0, 0, -50, 50, 100, -100, 0, 150, 650, 900, 1300, 1700, 2100, 2600, 3100, 3500, 4200, 4900, 5600, 6200, 6800, 7400, 8900, 10200, 11000, 12400, 13800, 14900
Kills (time killer victim): 07:42 Blue RedBot; 07:48 Blue RedSupport; 10:15 Red BlueTop; 13:10 Blue RedJungle; 13:16 Blue RedMid; 13:24 Blue RedTop; 17:05 Blue RedBot; 17:12 Red BlueSupport; 21:18 Blue RedJungle; 21:24 Blue RedMid; 21:30 Blue RedTop; 25:12 Blue RedSupport; 25:15 Blue RedBot; 25:19 Blue RedJungle; 25:23 Blue RedMid; 25:29 Blue RedTop (ace)
Objectives: 06:20 Blue grub; 08:10 Blue dragon; 12:30 Blue grub; 13:40 Blue tower; 14:15 Blue dragon; 16:05 Blue herald; 16:40 Blue tower; 18:30 Blue tower; 20:40 Blue atakhan; 21:45 Blue baron; 22:20 Blue tower; 22:50 Blue inhibitor; 25:45 Blue inhibitor; 26:55 Blue nexus

## Series B – "Comeback" (1 game, 36:00, Red wins)
Gold diff per minute 0–36: 0, 0, 50, 150, 200, 350, 500, 700, 950, 1150, 1400, 1800, 2100, 2400, 2700, 2900, 3200, 3500, 3700, 3800, 3900, 4200, 4500, 4100, 3800, 3400, 3100, 2900, 2600, 2200, -1200, -2800, -3600, -4400, -5500, -7900, -9400
Kills: 05:30 Blue RedJungle; 09:12 Blue RedTop; 14:20 Blue RedBot; 14:28 Blue RedSupport; 18:45 Red BlueTop; 22:40 Red BlueJungle; 25:10 Blue RedMid; 25:18 Red BlueBot; 29:28 Red BlueJungle; 29:32 Red BlueMid; 29:36 Blue RedSupport; 29:39 Red BlueBot; 29:44 Red BlueTop; 34:40 Red BlueSupport; 34:45 Red BlueJungle; 34:49 Red BlueBot; 34:53 Red BlueMid; 34:58 Red BlueTop (ace)
Objectives: 06:15 Blue grub; 07:50 Blue dragon; 11:45 Blue grub; 13:10 Blue dragon; 15:30 Blue herald; 16:00 Blue tower; 18:30 Blue tower; 19:20 Blue dragon; 21:20 Blue atakhan; 24:10 Red dragon; 29:55 Red baron; 30:50 Red tower; 31:30 Red tower; 32:20 Red inhibitor; 33:50 Red elder; 35:55 Red nexus
Claude note: the minute-29→30 swing (+2,200 → −1,200) is the Baron fight; the generator should place most of that jump at 29:28–29:55.

## Series C – "Throw" (2 games)
### Game 1 (34:00, Red wins)
Gold diff per minute 0–34: 0, 0, 100, 200, 350, 500, 650, 800, 950, 1100, 1400, 1700, 1900, 2100, 2400, 2600, 2800, 3000, 3200, 3500, 3800, 4100, 4400, 4600, 4800, 5000, 4900, 4600, 4300, 3900, 3500, 2800, -1600, -4100, -6200
Kills: 06:40 Blue RedBot; 10:05 Blue RedMid; 12:30 Red BlueSupport; 16:15 Blue RedTop; 19:40 Blue RedJungle; 19:48 Blue RedSupport; 24:20 Blue RedJungle; 31:00 Red BlueBot; 31:04 Red BlueSupport; 31:08 Red BlueMid; 31:13 Red BlueJungle; 31:18 Red BlueTop (ace)
Objectives: 06:10 Blue grub; 07:45 Blue dragon; 12:00 Blue grub; 13:20 Blue dragon; 15:10 Blue herald; 16:30 Blue tower; 19:55 Blue tower; 22:40 Blue atakhan; 24:50 Blue tower; 26:20 Blue dragon; 31:35 Red baron; 32:20 Red tower; 32:55 Red inhibitor; 33:55 Red nexus
### Game 2 (22:00, Blue wins)
Gold diff per minute 0–22: 0, 0, 50, 150, 250, 400, 600, 1000, 1400, 1800, 2200, 2600, 3100, 3600, 4200, 4900, 5500, 6100, 6900, 7700, 9200, 11000, 12600
Kills: 04:15 Blue RedTop; 07:20 Blue RedJungle; 11:40 Blue RedMid; 11:45 Blue RedBot; 11:52 Blue RedSupport; 16:10 Blue RedBot; 19:45 Blue RedSupport; 19:49 Blue RedBot; 19:53 Blue RedMid; 19:58 Blue RedJungle; 20:02 Blue RedTop (ace)
Objectives: 06:05 Blue grub; 07:35 Blue dragon; 11:58 Blue tower; 12:15 Blue grub; 13:10 Blue dragon; 15:25 Blue herald; 16:25 Blue tower; 20:20 Blue atakhan; 21:00 Blue inhibitor; 21:55 Blue nexus
