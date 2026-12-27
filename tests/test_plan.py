"""Days, repeats, reminders, wishes, shopping trips and the cards that open by themselves."""
from app import *
SUN = '2026-12-27T14:00:00+02:00'
with app() as p:
    g = p.open(at=SUN)
    feed(g, 'coffee every week, eggs tomorrow, cake at 2:05 pm'); s = saved(g)
    eq((s['coffee']['rep'], s['eggs']['day'], s['cake']['day'], s['cake']['time']), ('d7', '2026-12-28', '2026-12-27', '14:05'))
    # the list shows every day, each with its date; there is no calendar above it
    feed(g, 'jam tomorrow'); eq(saved(g)['jam']['day'], '2026-12-28'); eq(len(names(g)), 4); assert 'Tomorrow' in row(g, 'eggs').inner_text(); eq(g.locator('.hero input, .hero nav').count(), 0)
    g.click('#bar [data-v=plan]'); assert 'Tomorrow' in g.inner_text('#v-plan h3 >> nth=1'), g.inner_text('#v-plan'); g.click('#bar [data-v=list]')
    # rings when the time comes, once; later moves it
    g.clock.run_for(6 * 60000); g.wait_for_selector('#alarm[open]'); assert 'cake' in g.inner_text('#alarm'); tap(g, 'In 10 minutes', '#alarm')
    t = saved(g)['cake']['time']; assert '14:15' <= t <= '14:17', t
    g.clock.run_for(12 * 60000); g.wait_for_selector('#alarm[open]'); tap(g, 'Close', '#alarm'); g.clock.run_for(20 * 60000); eq(g.locator('#alarm[open]').count(), 0)
    # bought repeats leave, wait in Plan, survive clearing, and come back
    row(g, 'coffee').locator('.tick').click(); eq(saved(g)['coffee']['back'], '2027-01-03')
    row(g, 'jam').locator('.tick').click(); g.clock.run_for(1000)
    g.evaluate('document.querySelectorAll("dialog[open]").forEach(d => d.close()); parties.length = 0')
    g.click('[data-v=plan]'); assert 'Comes back' in g.inner_text('#v-plan'); g.click('[data-v=list]')
    g.locator('#filters').get_by_text('Bought').click(); g.click('#clear'); assert 'coffee' in saved(g) and 'jam' not in saved(g)
    data = g.evaluate('({...localStorage})'); data = {**{k[8:]: v for k, v in data.items()}, 'month': '2026-12'}  # the recap of December has been seen, so it does not open in between
    g = p.open(data, at='2027-01-03T10:00:00+02:00'); c = saved(g)['coffee']; eq((c['done'], c['day'], c['rep'], 'back' in c), (False, '2027-01-03', 'd7', False))
    # leftovers
    assert '2 things' in g.inner_text('#late'); g.click('#late'); tap(g, 'All to today'); eq(saved(g)['eggs']['day'], '2027-01-03'); assert not g.is_visible('#late')
    g.click('#toast button'); eq(saved(g)['eggs']['day'], '2026-12-28')
    # calendar file
    row(g, 'eggs').locator('.body').click()
    g.fill('#e-time', '10:00') # the alert appears once a time is set
    with g.expect_download() as d: g.get_by_text('Add an alert to iPhone Calendar').click()
    ics = Path(d.value.path()).read_bytes().decode(); assert 'DTSTART:20261228T100000\r\n' in ics and 'SUMMARY:🛒 Buy eggs\r\n' in ics and ics.endswith('END:VCALENDAR\r\n'), ics
    tap(g, 'Cancel')
    # wishes
    feed(g, 'someday a record player by june'); w = saved(g)['record player']; eq((w['wish'], w['by']), (True, '2027-06')); assert 'record player' not in names(g)
    g.click('[data-v=wish]'); g.fill('#w-new', 'red boots'); g.press('#w-new', 'Enter'); assert saved(g)['red boots']['wish']
    g.get_by_role('button', name='Buy red boots').click(); g.locator('#sheet').get_by_text('Put it on my list').click(); assert 'wish' not in saved(g)['red boots']
    g.get_by_role('button', name='Buy record player').click(); g.locator('#sheet').get_by_text('I already got it!').click(); g.clock.run_for(1000)
    assert 'wish1' in saved(g, 'game')['badges']; assert 'record player' in g.inner_text('#v-wish')

    # a shopping trip
    g = p.open({'items': [['m1', {'name': 'Milk', 'done': False, 'at': 1, 'price': 30, 'low': True}], ['b1', {'name': 'Bread', 'done': False, 'at': 2, 'low': True}]]}, at=SUN)
    take = lambda n: g.locator('#sheet .take', has_text=n)
    g.click('#shop'); take('Milk').click(); t = g.inner_text('#sheet'); assert '1 of 2' in t and '30 EGP' in t and 'timer' not in t.lower() and ':' not in t, t
    # what was just taken stays in its place for a moment, then goes to the basket; from there it can be put back
    assert take('Milk').is_visible(); g.clock.run_for(1600); eq(take('Milk').count(), 0); tap(g, 'Put back Milk'); assert '0 of 2' in g.inner_text('#sheet'); assert take('Milk').is_visible()
    take('Milk').click(); g.locator('#sheet #toast button').click(); assert '0 of 2' in g.inner_text('#sheet'); assert not saved(g)['Milk']['done']
    take('Milk').click(); g.clock.run_for(3000)
    g.evaluate('document.querySelector("#party").open && document.querySelector("#party").close(); parties.length = 0')
    # something remembered on the way joins the trip
    g.get_by_label('Add something to this trip').fill('jam x2'); g.keyboard.press('Enter'); assert take('jam').is_visible() and '1 of 3' in g.inner_text('#sheet'); eq(saved(g)['jam']['qty'], '2')
    # closing keeps the trip once something is taken
    tap(g, 'Close'); assert g.is_visible('#trip-on'); g.reload(); g.clock.run_for(1500); g.click('#trip-on'); assert '1 of 3' in g.inner_text('#sheet')
    tap(g, 'Finish'); t = g.inner_text('#sheet'); assert 'Home we go' in t and 'minute' not in t, t; g.evaluate('parties.length = 0'); tap(g, 'Rest tomorrow'); eq(saved(g)['Bread']['day'], '2026-12-28')
    # a trip with nothing taken leaves nothing behind; one saved by an earlier version, with a timer, still opens
    g.evaluate('document.querySelector("#party").open && document.querySelector("#party").close()')
    g.click('#shop'); tap(g, 'Close'); assert not g.is_visible('#trip-on'); eq(saved(g, 'trip'), None)
    g = p.open({'items': [['m1', {'name': 'Milk', 'done': False, 'at': 1}]], 'trip': {'start': 1798372800000, 'minutes': 15, 'list': 'main', 'ids': ['m1']}}, at=SUN); g.clock.run_for(3000); assert 'Time' not in g.inner_text('#toast'); g.click('#trip-on'); assert g.locator('#sheet .take', has_text='Milk').is_visible()

    # cards: morning briefing once a day, last month's recap, Sunday backup
    day = lambda name, **k: [name[:2] + '1', {'name': name, 'done': False, 'at': 1, 'low': True, **k}]
    g = p.open({'items': [day('Milk', day='2026-12-28')], 'brief': '08:00', 'name': 'Habiba'}, at='2026-12-28T09:00:00+02:00'); g.clock.run_for(1500)
    assert 'Good morning, Habiba' in g.inner_text('#sheet') and 'Milk' in g.inner_text('#sheet'); tap(g, 'Let’s go!'); g.reload(); g.clock.run_for(1500); eq(g.locator('#sheet[open]').count(), 0)
    g = p.open({'items': [day('Milk')], 'bought': [{'id': 'x', 'name': 'Jam', 'at': 1797000000000, 'cost': 20}]}, at='2027-01-01T09:00:00+02:00'); g.clock.run_for(1500); assert 'December 2026' in g.inner_text('#sheet')
    with g.expect_download() as d: tap(g, 'Share as a picture')
    assert d.value.suggested_filename == 'munchie-2026-12.png'
    g = p.open({'items': [day('Milk'), day('Tea'), day('Jam')], 'backed': None}, at=SUN); g.clock.run_for(1500); assert 'backup' in g.inner_text('#sheet')
    # a monthly thing of the 31st is back on the 31st after February
    g = p.open({'items': [['r', {'name': 'Rent', 'done': False, 'at': 1, 'rep': 'm1', 'day': '2027-01-31'}]]}, at='2027-01-31T10:00:00')
    g.evaluate('() => setDone(get("r"), true)'); eq(saved(g)['Rent']['back'], '2027-02-28')
    g.evaluate('() => { patch(get("r"), { done: false, back: undefined, day: "2027-02-28" }); }'); g.clock.set_system_time('2027-02-28T10:00:00'); g.evaluate('() => setDone(get("r"), true)'); eq(saved(g)['Rent']['back'], '2027-03-31')
    eq(p.errors, [])
print('plan ok')
