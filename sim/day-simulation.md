# Houston day simulation

- Night 14:00 → 06:30 at 60×, 9 events
- Demo mode (skip quiet time): 2 min 46 s from Start to the exit message, 3 min 46 s incl. exit finale
- Full length:                 18 min 15 s real time
- Late jet first flagged to ops at 19:15, public card at 20:15
- Cards handled: 7/7 · broadcasts: 6
- Close-all night: 5 cards, 0 broadcasts, events skipped: e5b, e6
- Slow operator (90 s a card): 11 min 7 s from Start to the exit message
- No-swap night: 6 cards, 4 broadcasts, events skipped: e6

## Issues found automatically
- none

## Demo mode run
```
14:00  SKIP    demo mode jumps to 15:58
15:58  WALL    NOW — · NEXT KAIRA 19:30
15:58  PLAN    (none)
15:59…  (quiet)
16:00  SIGNAL  [traffic] DN39 from Eforie at 2× normal travel time (~70 min)
16:00    CARD  c1 (medium) "Arrivals: DN39 is jammed from the north"
16:00    CLOCK auto-paused for c1
16:00  APPROVE c1 · 0 min after detection
16:00  PLAN    leave 17:40 · gate A · arrive 18:50
16:01…  (quiet)
16:06  SKIP    demo mode jumps to 19:13
19:13  PLAN    headliner NOVA 23:00 · next KAIRA 19:30 · gate A
19:14…  (quiet)
19:15  SIGNAL  [flight] Early warning: NOVA's jet hasn't left Milan, 15 min past planned take-off
19:15    CARD  c0 (medium, ops only) "Watch: headliner's jet hasn't taken off"
19:16…  (quiet)
19:19  ACK     c0 · 4 min after detection
19:20…  (quiet)
19:22  SKIP    demo mode jumps to 20:13
20:13  WALL    NOW KAIRA · NEXT VORTEX BOYS 21:00
20:13  PLAN    headliner NOVA 23:00 · next VORTEX BOYS 21:00 · gate A
20:14…  (quiet)
20:15  SIGNAL  [flight] NOVA's jet still on the ground in Milan, 75 min late
20:15    CARD  c2 (high) "Headliner will land after their set time"
20:15    CLOCK auto-paused for c2
20:15  START   presenter resumes (c2 waits for artist OK)
20:16…  (quiet)
20:20  SIGNAL  [schedule] NOVA's team confirms the swap
20:20    ARTIST OK for c2
20:20    CLOCK auto-paused for c2
20:20  APPROVE c2 · 5 min after detection
20:20  WALL    MESSAGE "NEW TIMES · ECHO 9 23:00 · NOVA 00:30"
20:20  PLAN    headliner NOVA 00:30 · next VORTEX BOYS 21:00 · gate A
20:21…  (quiet)
20:26  SKIP    demo mode jumps to 22:38
22:38  WALL    NOW VORTEX BOYS · NEXT ECHO 9 23:00
22:38  PLAN    headliner NOVA 00:30 · next ECHO 9 23:00 · gate A
22:39…  (quiet)
22:40  SIGNAL  [weather] Rain radar: storm cell 20 min away, moving in from the west-south-west
22:40    CARD  c3 (high) "Storm in 20 minutes over the site"
22:40    CLOCK auto-paused for c3
22:40  APPROVE c3 · 0 min after detection
22:40  WALL    MESSAGE "Rain in 20 min · Shelter: Arena hall, Berăria, Promenade arcades"
22:40  PLAN    rain: shelter in Arena hall / Berăria / arcades
22:41…  (quiet)
22:46  SKIP    demo mode jumps to 23:03
23:03…  (quiet)
23:05  SIGNAL  [flight] NOVA landed at Constanța (CND). Convoy ETA 23:50
23:06…  (quiet)
23:08  SKIP    demo mode jumps to 23:18
23:18  WALL    NOW ECHO 9 · NEXT NOVA 00:30
23:19…  (quiet)
23:20  SIGNAL  [weather] Storm cell has passed. Radar clear for the next 2 h
23:20    CARD  c3b (low) "All clear: rain is over"
23:20    CLOCK auto-paused for c3b
23:20  APPROVE c3b · 0 min after detection
23:20  WALL    MESSAGE "Rain's over · Terraces open again"
23:20  PLAN    headliner NOVA 00:30 · next — · gate A
23:21…  (quiet)
23:26  SKIP    demo mode jumps to 00:28
00:28  WALL    NOW ECHO 9 · NEXT NOVA 00:30
00:29…  (quiet)
00:30  SIGNAL  [schedule] NOVA on stage
00:30    CARD  c4 (low) "Headliner is on stage"
00:30    CLOCK auto-paused for c4
00:30  WALL    NOW NOVA · NEXT LUNA RAY 02:00
00:30  PLAN    headliner NOVA 00:30 · next LUNA RAY 02:00 · gate A
00:30  APPROVE c4 · 0 min after detection
00:30  WALL    MESSAGE "ON STAGE NOW: NOVA"
00:31…  (quiet)
00:36  SKIP    demo mode jumps to 05:28
05:28  WALL    NOW DJ ORBIT · NEXT —
05:28  PLAN    headliner NOVA 00:30 · next — · gate A
05:29…  (quiet)
05:30  SIGNAL  [crowd] Last set ends. 118,000 still on site
05:30    CARD  c5 (high) "Exit: everyone is about to leave at once"
05:30    CLOCK auto-paused for c5
05:30  WALL    logo
05:30  APPROVE c5 · 0 min after detection
05:30  WALL    MESSAGE "EXIT BY GATE · D 05:30 · C 05:45 · B 06:00 · A 06:15"
05:30  PLAN    exit wave gate A 06:15
05:31…  (quiet)
06:15  PLAN    gate A leaving now
06:16…  (quiet)
06:30  END     clock stops
06:30  WALL    logo
```

## Ops says no to the swap (demo mode)
```
14:00  SKIP    demo mode jumps to 15:58
15:58  WALL    NOW — · NEXT KAIRA 19:30
15:58  PLAN    (none)
15:59…  (quiet)
16:00  SIGNAL  [traffic] DN39 from Eforie at 2× normal travel time (~70 min)
16:00    CARD  c1 (medium) "Arrivals: DN39 is jammed from the north"
16:00    CLOCK auto-paused for c1
16:00  APPROVE c1 · 0 min after detection
16:00  PLAN    leave 17:40 · gate A · arrive 18:50
16:01…  (quiet)
16:06  SKIP    demo mode jumps to 19:13
19:13  PLAN    headliner NOVA 23:00 · next KAIRA 19:30 · gate A
19:14…  (quiet)
19:15  SIGNAL  [flight] Early warning: NOVA's jet hasn't left Milan, 15 min past planned take-off
19:15    CARD  c0 (medium, ops only) "Watch: headliner's jet hasn't taken off"
19:16…  (quiet)
19:19  ACK     c0 · 4 min after detection
19:20…  (quiet)
19:22  SKIP    demo mode jumps to 20:13
20:13  WALL    NOW KAIRA · NEXT VORTEX BOYS 21:00
20:13  PLAN    headliner NOVA 23:00 · next VORTEX BOYS 21:00 · gate A
20:14…  (quiet)
20:15  SIGNAL  [flight] NOVA's jet still on the ground in Milan, 75 min late
20:15    CARD  c2 (high) "Headliner will land after their set time"
20:15    CLOCK auto-paused for c2
20:15  START   presenter resumes (c2 waits for artist OK)
20:16…  (quiet)
20:20  SIGNAL  [schedule] NOVA's team confirms the swap
20:20    ARTIST OK for c2
20:20    CLOCK auto-paused for c2
20:20  CLOSE   c2 · "Wait and see", nothing sent
20:21…  (quiet)
20:23  SKIP    demo mode jumps to 22:38
22:38  WALL    NOW VORTEX BOYS · NEXT NOVA DELAYED
22:38  PLAN    headliner NOVA 23:00 · next — · gate A
22:39…  (quiet)
22:40  SIGNAL  [weather] Rain radar: storm cell 20 min away, moving in from the west-south-west
22:40    CARD  c3 (high) "Storm in 20 minutes over the site"
22:40    CLOCK auto-paused for c3
22:40  APPROVE c3 · 0 min after detection
22:40  WALL    MESSAGE "Rain in 20 min · Shelter: Arena hall, Berăria, Promenade arcades"
22:40  PLAN    rain: shelter in Arena hall / Berăria / arcades
22:41…  (quiet)
22:46  SKIP    demo mode jumps to 23:03
23:03…  (quiet)
23:05  SIGNAL  [flight] NOVA landed at Constanța (CND). Convoy ETA 23:50
23:06…  (quiet)
23:08  SKIP    demo mode jumps to 23:18
23:18  WALL    NOW NOVA (DELAYED) · NEXT ECHO 9 00:30
23:19…  (quiet)
23:20  SIGNAL  [weather] Storm cell has passed. Radar clear for the next 2 h
23:20    CARD  c3b (low) "All clear: rain is over"
23:20    CLOCK auto-paused for c3b
23:20  APPROVE c3b · 0 min after detection
23:20  WALL    MESSAGE "Rain's over · Terraces open again"
23:20  PLAN    headliner NOVA 23:00 · next ECHO 9 00:30 · gate A
23:21…  (quiet)
23:26  SKIP    demo mode jumps to 00:28
00:28  WALL    NOW NOVA · NEXT ECHO 9 00:30
00:29…  (quiet)
00:30  SKIP    e6 "NOVA on stage" (needs c2)
00:30  SKIP    demo mode jumps to 05:28
05:28  WALL    NOW DJ ORBIT · NEXT —
05:28  PLAN    headliner NOVA 23:00 · next — · gate A
05:29…  (quiet)
05:30  SIGNAL  [crowd] Last set ends. 118,000 still on site
05:30    CARD  c5 (high) "Exit: everyone is about to leave at once"
05:30    CLOCK auto-paused for c5
05:30  WALL    logo
05:30  APPROVE c5 · 0 min after detection
05:30  WALL    MESSAGE "EXIT BY GATE · D 05:30 · C 05:45 · B 06:00 · A 06:15"
05:30  PLAN    exit wave gate A 06:15
05:31…  (quiet)
06:15  PLAN    gate A leaving now
06:16…  (quiet)
06:30  END     clock stops
06:30  WALL    logo
```

## Full-length run, minute by minute
```
14:00  WALL    NOW — · NEXT KAIRA 19:30
14:00  PLAN    (none)
14:01  ·
14:02  ·
14:03  ·
14:04  ·
14:05  ·
14:06  ·
14:07  ·
14:08  ·
14:09  ·
14:10  ·
14:11  ·
14:12  ·
14:13  ·
14:14  ·
14:15  ·
14:16  ·
14:17  ·
14:18  ·
14:19  ·
14:20  ·
14:21  ·
14:22  ·
14:23  ·
14:24  ·
14:25  ·
14:26  ·
14:27  ·
14:28  ·
14:29  ·
14:30  ·
14:31  ·
14:32  ·
14:33  ·
14:34  ·
14:35  ·
14:36  ·
14:37  ·
14:38  ·
14:39  ·
14:40  ·
14:41  ·
14:42  ·
14:43  ·
14:44  ·
14:45  ·
14:46  ·
14:47  ·
14:48  ·
14:49  ·
14:50  ·
14:51  ·
14:52  ·
14:53  ·
14:54  ·
14:55  ·
14:56  ·
14:57  ·
14:58  ·
14:59  ·
15:00  ·
15:01  ·
15:02  ·
15:03  ·
15:04  ·
15:05  ·
15:06  ·
15:07  ·
15:08  ·
15:09  ·
15:10  ·
15:11  ·
15:12  ·
15:13  ·
15:14  ·
15:15  ·
15:16  ·
15:17  ·
15:18  ·
15:19  ·
15:20  ·
15:21  ·
15:22  ·
15:23  ·
15:24  ·
15:25  ·
15:26  ·
15:27  ·
15:28  ·
15:29  ·
15:30  ·
15:31  ·
15:32  ·
15:33  ·
15:34  ·
15:35  ·
15:36  ·
15:37  ·
15:38  ·
15:39  ·
15:40  ·
15:41  ·
15:42  ·
15:43  ·
15:44  ·
15:45  ·
15:46  ·
15:47  ·
15:48  ·
15:49  ·
15:50  ·
15:51  ·
15:52  ·
15:53  ·
15:54  ·
15:55  ·
15:56  ·
15:57  ·
15:58  ·
15:59  ·
16:00  SIGNAL  [traffic] DN39 from Eforie at 2× normal travel time (~70 min)
16:00    CARD  c1 (medium) "Arrivals: DN39 is jammed from the north"
16:00    CLOCK auto-paused for c1
16:00  APPROVE c1 · 0 min after detection
16:00  PLAN    leave 17:40 · gate A · arrive 18:50
16:01  ·
16:02  ·
16:03  ·
16:04  ·
16:05  ·
16:06  ·
16:07  ·
16:08  ·
16:09  ·
16:10  ·
16:11  ·
16:12  ·
16:13  ·
16:14  ·
16:15  ·
16:16  ·
16:17  ·
16:18  ·
16:19  ·
16:20  ·
16:21  ·
16:22  ·
16:23  ·
16:24  ·
16:25  ·
16:26  ·
16:27  ·
16:28  ·
16:29  ·
16:30  ·
16:31  ·
16:32  ·
16:33  ·
16:34  ·
16:35  ·
16:36  ·
16:37  ·
16:38  ·
16:39  ·
16:40  ·
16:41  ·
16:42  ·
16:43  ·
16:44  ·
16:45  ·
16:46  ·
16:47  ·
16:48  ·
16:49  ·
16:50  ·
16:51  ·
16:52  ·
16:53  ·
16:54  ·
16:55  ·
16:56  ·
16:57  ·
16:58  ·
16:59  ·
17:00  ·
17:01  ·
17:02  ·
17:03  ·
17:04  ·
17:05  ·
17:06  ·
17:07  ·
17:08  ·
17:09  ·
17:10  ·
17:11  ·
17:12  ·
17:13  ·
17:14  ·
17:15  ·
17:16  ·
17:17  ·
17:18  ·
17:19  ·
17:20  ·
17:21  ·
17:22  ·
17:23  ·
17:24  ·
17:25  ·
17:26  ·
17:27  ·
17:28  ·
17:29  ·
17:30  ·
17:31  ·
17:32  ·
17:33  ·
17:34  ·
17:35  ·
17:36  ·
17:37  ·
17:38  ·
17:39  ·
17:40  PLAN    on your way · arrive 18:50 · gate A
17:41  ·
17:42  ·
17:43  ·
17:44  ·
17:45  ·
17:46  ·
17:47  ·
17:48  ·
17:49  ·
17:50  ·
17:51  ·
17:52  ·
17:53  ·
17:54  ·
17:55  ·
17:56  ·
17:57  ·
17:58  ·
17:59  ·
18:00  ·
18:01  ·
18:02  ·
18:03  ·
18:04  ·
18:05  ·
18:06  ·
18:07  ·
18:08  ·
18:09  ·
18:10  ·
18:11  ·
18:12  ·
18:13  ·
18:14  ·
18:15  ·
18:16  ·
18:17  ·
18:18  ·
18:19  ·
18:20  ·
18:21  ·
18:22  ·
18:23  ·
18:24  ·
18:25  ·
18:26  ·
18:27  ·
18:28  ·
18:29  ·
18:30  ·
18:31  ·
18:32  ·
18:33  ·
18:34  ·
18:35  ·
18:36  ·
18:37  ·
18:38  ·
18:39  ·
18:40  ·
18:41  ·
18:42  ·
18:43  ·
18:44  ·
18:45  ·
18:46  ·
18:47  ·
18:48  ·
18:49  ·
18:50  PLAN    headliner NOVA 23:00 · next KAIRA 19:30 · gate A
18:51  ·
18:52  ·
18:53  ·
18:54  ·
18:55  ·
18:56  ·
18:57  ·
18:58  ·
18:59  ·
19:00  ·
19:01  ·
19:02  ·
19:03  ·
19:04  ·
19:05  ·
19:06  ·
19:07  ·
19:08  ·
19:09  ·
19:10  ·
19:11  ·
19:12  ·
19:13  ·
19:14  ·
19:15  SIGNAL  [flight] Early warning: NOVA's jet hasn't left Milan, 15 min past planned take-off
19:15    CARD  c0 (medium, ops only) "Watch: headliner's jet hasn't taken off"
19:16  ·
19:17  ·
19:18  ·
19:19  ACK     c0 · 4 min after detection
19:20  ·
19:21  ·
19:22  ·
19:23  ·
19:24  ·
19:25  ·
19:26  ·
19:27  ·
19:28  ·
19:29  ·
19:30  WALL    NOW KAIRA · NEXT VORTEX BOYS 21:00
19:30  PLAN    headliner NOVA 23:00 · next VORTEX BOYS 21:00 · gate A
19:31  ·
19:32  ·
19:33  ·
19:34  ·
19:35  ·
19:36  ·
19:37  ·
19:38  ·
19:39  ·
19:40  ·
19:41  ·
19:42  ·
19:43  ·
19:44  ·
19:45  ·
19:46  ·
19:47  ·
19:48  ·
19:49  ·
19:50  ·
19:51  ·
19:52  ·
19:53  ·
19:54  ·
19:55  ·
19:56  ·
19:57  ·
19:58  ·
19:59  ·
20:00  ·
20:01  ·
20:02  ·
20:03  ·
20:04  ·
20:05  ·
20:06  ·
20:07  ·
20:08  ·
20:09  ·
20:10  ·
20:11  ·
20:12  ·
20:13  ·
20:14  ·
20:15  SIGNAL  [flight] NOVA's jet still on the ground in Milan, 75 min late
20:15    CARD  c2 (high) "Headliner will land after their set time"
20:15    CLOCK auto-paused for c2
20:15  START   presenter resumes (c2 waits for artist OK)
20:16  ·
20:17  ·
20:18  ·
20:19  ·
20:20  SIGNAL  [schedule] NOVA's team confirms the swap
20:20    ARTIST OK for c2
20:20    CLOCK auto-paused for c2
20:20  APPROVE c2 · 5 min after detection
20:20  WALL    MESSAGE "NEW TIMES · ECHO 9 23:00 · NOVA 00:30"
20:20  PLAN    headliner NOVA 00:30 · next VORTEX BOYS 21:00 · gate A
20:21  ·
20:22  ·
20:23  ·
20:24  ·
20:25  ·
20:26  ·
20:27  ·
20:28  ·
20:29  ·
20:30  ·
20:31  ·
20:32  ·
20:33  ·
20:34  ·
20:35  ·
20:36  ·
20:37  ·
20:38  ·
20:39  ·
20:40  WALL    NOW KAIRA · NEXT VORTEX BOYS 21:00
20:41  ·
20:42  ·
20:43  ·
20:44  ·
20:45  ·
20:46  ·
20:47  ·
20:48  ·
20:49  ·
20:50  ·
20:51  ·
20:52  ·
20:53  ·
20:54  ·
20:55  ·
20:56  ·
20:57  ·
20:58  ·
20:59  ·
21:00  WALL    NOW VORTEX BOYS · NEXT ECHO 9 23:00
21:00  PLAN    headliner NOVA 00:30 · next ECHO 9 23:00 · gate A
21:01  ·
21:02  ·
21:03  ·
21:04  ·
21:05  ·
21:06  ·
21:07  ·
21:08  ·
21:09  ·
21:10  ·
21:11  ·
21:12  ·
21:13  ·
21:14  ·
21:15  ·
21:16  ·
21:17  ·
21:18  ·
21:19  ·
21:20  ·
21:21  ·
21:22  ·
21:23  ·
21:24  ·
21:25  ·
21:26  ·
21:27  ·
21:28  ·
21:29  ·
21:30  ·
21:31  ·
21:32  ·
21:33  ·
21:34  ·
21:35  ·
21:36  ·
21:37  ·
21:38  ·
21:39  ·
21:40  ·
21:41  ·
21:42  ·
21:43  ·
21:44  ·
21:45  ·
21:46  ·
21:47  ·
21:48  ·
21:49  ·
21:50  ·
21:51  ·
21:52  ·
21:53  ·
21:54  ·
21:55  ·
21:56  ·
21:57  ·
21:58  ·
21:59  ·
22:00  ·
22:01  ·
22:02  ·
22:03  ·
22:04  ·
22:05  ·
22:06  ·
22:07  ·
22:08  ·
22:09  ·
22:10  ·
22:11  ·
22:12  ·
22:13  ·
22:14  ·
22:15  ·
22:16  ·
22:17  ·
22:18  ·
22:19  ·
22:20  ·
22:21  ·
22:22  ·
22:23  ·
22:24  ·
22:25  ·
22:26  ·
22:27  ·
22:28  ·
22:29  ·
22:30  ·
22:31  ·
22:32  ·
22:33  ·
22:34  ·
22:35  ·
22:36  ·
22:37  ·
22:38  ·
22:39  ·
22:40  SIGNAL  [weather] Rain radar: storm cell 20 min away, moving in from the west-south-west
22:40    CARD  c3 (high) "Storm in 20 minutes over the site"
22:40    CLOCK auto-paused for c3
22:40  APPROVE c3 · 0 min after detection
22:40  WALL    MESSAGE "Rain in 20 min · Shelter: Arena hall, Berăria, Promenade arcades"
22:40  PLAN    rain: shelter in Arena hall / Berăria / arcades
22:41  ·
22:42  ·
22:43  ·
22:44  ·
22:45  ·
22:46  ·
22:47  ·
22:48  ·
22:49  ·
22:50  ·
22:51  ·
22:52  ·
22:53  ·
22:54  ·
22:55  ·
22:56  ·
22:57  ·
22:58  ·
22:59  ·
23:00  ·
23:01  ·
23:02  ·
23:03  ·
23:04  ·
23:05  SIGNAL  [flight] NOVA landed at Constanța (CND). Convoy ETA 23:50
23:06  ·
23:07  ·
23:08  ·
23:09  ·
23:10  ·
23:11  ·
23:12  ·
23:13  ·
23:14  ·
23:15  WALL    NOW ECHO 9 · NEXT NOVA 00:30
23:16  ·
23:17  ·
23:18  ·
23:19  ·
23:20  SIGNAL  [weather] Storm cell has passed. Radar clear for the next 2 h
23:20    CARD  c3b (low) "All clear: rain is over"
23:20    CLOCK auto-paused for c3b
23:20  APPROVE c3b · 0 min after detection
23:20  WALL    MESSAGE "Rain's over · Terraces open again"
23:20  PLAN    headliner NOVA 00:30 · next — · gate A
23:21  ·
23:22  ·
23:23  ·
23:24  ·
23:25  ·
23:26  ·
23:27  ·
23:28  ·
23:29  ·
23:30  ·
23:31  ·
23:32  ·
23:33  ·
23:34  ·
23:35  WALL    NOW ECHO 9 · NEXT NOVA 00:30
23:36  ·
23:37  ·
23:38  ·
23:39  ·
23:40  ·
23:41  ·
23:42  ·
23:43  ·
23:44  ·
23:45  ·
23:46  ·
23:47  ·
23:48  ·
23:49  ·
23:50  ·
23:51  ·
23:52  ·
23:53  ·
23:54  ·
23:55  ·
23:56  ·
23:57  ·
23:58  ·
23:59  ·
00:00  ·
00:01  ·
00:02  ·
00:03  ·
00:04  ·
00:05  ·
00:06  ·
00:07  ·
00:08  ·
00:09  ·
00:10  ·
00:11  ·
00:12  ·
00:13  ·
00:14  ·
00:15  ·
00:16  ·
00:17  ·
00:18  ·
00:19  ·
00:20  ·
00:21  ·
00:22  ·
00:23  ·
00:24  ·
00:25  ·
00:26  ·
00:27  ·
00:28  ·
00:29  ·
00:30  SIGNAL  [schedule] NOVA on stage
00:30    CARD  c4 (low) "Headliner is on stage"
00:30    CLOCK auto-paused for c4
00:30  WALL    NOW NOVA · NEXT LUNA RAY 02:00
00:30  PLAN    headliner NOVA 00:30 · next LUNA RAY 02:00 · gate A
00:30  APPROVE c4 · 0 min after detection
00:30  WALL    MESSAGE "ON STAGE NOW: NOVA"
00:31  ·
00:32  ·
00:33  ·
00:34  ·
00:35  ·
00:36  ·
00:37  ·
00:38  ·
00:39  ·
00:40  ·
00:41  ·
00:42  ·
00:43  ·
00:44  ·
00:45  WALL    NOW NOVA · NEXT LUNA RAY 02:00
00:46  ·
00:47  ·
00:48  ·
00:49  ·
00:50  ·
00:51  ·
00:52  ·
00:53  ·
00:54  ·
00:55  ·
00:56  ·
00:57  ·
00:58  ·
00:59  ·
01:00  ·
01:01  ·
01:02  ·
01:03  ·
01:04  ·
01:05  ·
01:06  ·
01:07  ·
01:08  ·
01:09  ·
01:10  ·
01:11  ·
01:12  ·
01:13  ·
01:14  ·
01:15  ·
01:16  ·
01:17  ·
01:18  ·
01:19  ·
01:20  ·
01:21  ·
01:22  ·
01:23  ·
01:24  ·
01:25  ·
01:26  ·
01:27  ·
01:28  ·
01:29  ·
01:30  ·
01:31  ·
01:32  ·
01:33  ·
01:34  ·
01:35  ·
01:36  ·
01:37  ·
01:38  ·
01:39  ·
01:40  ·
01:41  ·
01:42  ·
01:43  ·
01:44  ·
01:45  ·
01:46  ·
01:47  ·
01:48  ·
01:49  ·
01:50  ·
01:51  ·
01:52  ·
01:53  ·
01:54  ·
01:55  ·
01:56  ·
01:57  ·
01:58  ·
01:59  ·
02:00  WALL    NOW LUNA RAY · NEXT DJ ORBIT 03:30
02:00  PLAN    headliner NOVA 00:30 · next DJ ORBIT 03:30 · gate A
02:01  ·
02:02  ·
02:03  ·
02:04  ·
02:05  ·
02:06  ·
02:07  ·
02:08  ·
02:09  ·
02:10  ·
02:11  ·
02:12  ·
02:13  ·
02:14  ·
02:15  ·
02:16  ·
02:17  ·
02:18  ·
02:19  ·
02:20  ·
02:21  ·
02:22  ·
02:23  ·
02:24  ·
02:25  ·
02:26  ·
02:27  ·
02:28  ·
02:29  ·
02:30  ·
02:31  ·
02:32  ·
02:33  ·
02:34  ·
02:35  ·
02:36  ·
02:37  ·
02:38  ·
02:39  ·
02:40  ·
02:41  ·
02:42  ·
02:43  ·
02:44  ·
02:45  ·
02:46  ·
02:47  ·
02:48  ·
02:49  ·
02:50  ·
02:51  ·
02:52  ·
02:53  ·
02:54  ·
02:55  ·
02:56  ·
02:57  ·
02:58  ·
02:59  ·
03:00  ·
03:01  ·
03:02  ·
03:03  ·
03:04  ·
03:05  ·
03:06  ·
03:07  ·
03:08  ·
03:09  ·
03:10  ·
03:11  ·
03:12  ·
03:13  ·
03:14  ·
03:15  ·
03:16  ·
03:17  ·
03:18  ·
03:19  ·
03:20  ·
03:21  ·
03:22  ·
03:23  ·
03:24  ·
03:25  ·
03:26  ·
03:27  ·
03:28  ·
03:29  ·
03:30  WALL    NOW DJ ORBIT · NEXT —
03:30  PLAN    headliner NOVA 00:30 · next — · gate A
03:31  ·
03:32  ·
03:33  ·
03:34  ·
03:35  ·
03:36  ·
03:37  ·
03:38  ·
03:39  ·
03:40  ·
03:41  ·
03:42  ·
03:43  ·
03:44  ·
03:45  ·
03:46  ·
03:47  ·
03:48  ·
03:49  ·
03:50  ·
03:51  ·
03:52  ·
03:53  ·
03:54  ·
03:55  ·
03:56  ·
03:57  ·
03:58  ·
03:59  ·
04:00  ·
04:01  ·
04:02  ·
04:03  ·
04:04  ·
04:05  ·
04:06  ·
04:07  ·
04:08  ·
04:09  ·
04:10  ·
04:11  ·
04:12  ·
04:13  ·
04:14  ·
04:15  ·
04:16  ·
04:17  ·
04:18  ·
04:19  ·
04:20  ·
04:21  ·
04:22  ·
04:23  ·
04:24  ·
04:25  ·
04:26  ·
04:27  ·
04:28  ·
04:29  ·
04:30  ·
04:31  ·
04:32  ·
04:33  ·
04:34  ·
04:35  ·
04:36  ·
04:37  ·
04:38  ·
04:39  ·
04:40  ·
04:41  ·
04:42  ·
04:43  ·
04:44  ·
04:45  ·
04:46  ·
04:47  ·
04:48  ·
04:49  ·
04:50  ·
04:51  ·
04:52  ·
04:53  ·
04:54  ·
04:55  ·
04:56  ·
04:57  ·
04:58  ·
04:59  ·
05:00  ·
05:01  ·
05:02  ·
05:03  ·
05:04  ·
05:05  ·
05:06  ·
05:07  ·
05:08  ·
05:09  ·
05:10  ·
05:11  ·
05:12  ·
05:13  ·
05:14  ·
05:15  ·
05:16  ·
05:17  ·
05:18  ·
05:19  ·
05:20  ·
05:21  ·
05:22  ·
05:23  ·
05:24  ·
05:25  ·
05:26  ·
05:27  ·
05:28  ·
05:29  ·
05:30  SIGNAL  [crowd] Last set ends. 118,000 still on site
05:30    CARD  c5 (high) "Exit: everyone is about to leave at once"
05:30    CLOCK auto-paused for c5
05:30  WALL    logo
05:30  APPROVE c5 · 0 min after detection
05:30  WALL    MESSAGE "EXIT BY GATE · D 05:30 · C 05:45 · B 06:00 · A 06:15"
05:30  PLAN    exit wave gate A 06:15
05:31  ·
05:32  ·
05:33  ·
05:34  ·
05:35  ·
05:36  ·
05:37  ·
05:38  ·
05:39  ·
05:40  ·
05:41  ·
05:42  ·
05:43  ·
05:44  ·
05:45  ·
05:46  ·
05:47  ·
05:48  ·
05:49  ·
05:50  ·
05:51  ·
05:52  ·
05:53  ·
05:54  ·
05:55  ·
05:56  ·
05:57  ·
05:58  ·
05:59  ·
06:00  ·
06:01  ·
06:02  ·
06:03  ·
06:04  ·
06:05  ·
06:06  ·
06:07  ·
06:08  ·
06:09  ·
06:10  ·
06:11  ·
06:12  ·
06:13  ·
06:14  ·
06:15  PLAN    gate A leaving now
06:16  ·
06:17  ·
06:18  ·
06:19  ·
06:20  ·
06:21  ·
06:22  ·
06:23  ·
06:24  ·
06:25  ·
06:26  ·
06:27  ·
06:28  ·
06:29  ·
06:30  END     clock stops
06:30  WALL    logo
```