"""What Munchie understands from one sentence. Today is Sunday 27 December 2026, 14:00."""
from app import *
with app() as p:
    g = p.open(at='2026-12-27T14:00:00+02:00')
    parse = lambda s: g.evaluate('s => { const x = parse(s); for (const k in x) if (!x[k]) delete x[k]; return x }', s)
    for text, want in {
        'milk': {'name': 'milk'},
        '2 kg rice every week': {'name': 'rice', 'qty': '2 kg', 'rep': 'd7'},
        'eggs x12 tomorrow at 6pm': {'name': 'eggs', 'qty': '12', 'day': '2026-12-28', 'time': '18:00'},
        'coffee every friday at 6pm': {'name': 'coffee', 'rep': 'd7', 'day': '2027-01-01', 'time': '18:00'},
        'mug 150 egp': {'name': 'mug', 'price': 150},
        'gift jan 5 200 egp': {'name': 'gift', 'day': '2027-01-05', 'price': 200},
        'bread for the weekend': {'name': 'bread', 'day': '2027-01-01'},
        'cake tonight': {'name': 'cake', 'day': '2026-12-27', 'time': '20:00'},
        'soap 1pm': {'name': 'soap', 'day': '2026-12-28', 'time': '13:00'},
        'I need to order a charger next friday': {'name': 'charger', 'day': '2027-01-01'},
        'Tomorrow bread': {'name': 'bread', 'day': '2026-12-28'},
        'milk!': {'name': 'milk', 'urgent': True}, 'milk asap': {'name': 'milk', 'urgent': True},
        'pen every 10 days': {'name': 'pen', 'rep': 'd10'}, 'rent every month': {'name': 'rent', 'rep': 'm1'},
        'https://shop.example/mug': {'name': 'shop.example', 'link': 'https://shop.example/mug'},
        'لبن بكرة': {'name': 'لبن', 'day': '2026-12-28'}, 'رز كل اسبوع': {'name': 'رز', 'rep': 'd7'}, '٣ لبن': {'name': 'لبن', 'qty': '3'},
        # said out loud, with the words people put around it
        "I'm gonna need diet sugar, please": {'name': 'diet sugar'}, 'I’m going to need some rice tomorrow please': {'name': 'rice', 'day': '2026-12-28'},
        "so I'll need to buy 2 kg tomatoes": {'name': 'tomatoes', 'qty': '2 kg'}, 'can you add honey to my list please': {'name': 'honey'}, "don't forget the eggs": {'name': 'eggs'},
        'we also need milk': {'name': 'milk'}, 'I’d like a mug, thanks': {'name': 'mug'}, 'لو سمحت عايزة لبن': {'name': 'لبن'}, 'love heart candles': {'name': 'love heart candles'}, 'I can’t believe it’s not butter': {'name': 'I can’t believe it’s not butter'},
        # these are names, not days, times or amounts
        'weekend bag': {'name': 'weekend bag'}, 'daily vitamins': {'name': 'daily vitamins'}, 'get well card': {'name': 'get well card'},
        '7up': {'name': '7up'}, 'sun cream': {'name': 'sun cream'}, 'today': {'name': 'today'}, 'TV 55 inch': {'name': 'TV 55 inch'}, 'soap 25pm': {'name': 'soap 25pm'},
    }.items(): eq((text, parse(text)), (text, want))
    eq(g.evaluate('parseWish("someday an espresso machine by march")'), {'name': 'espresso machine', 'note': 'Maybe by March 2027'})
    eq(g.evaluate('parseWish("milk")'), None)
    eq(g.evaluate('''split("I'm gonna need diet sugar, please").map(parse)'''), [{'name': 'diet sugar'}])
    eq(g.evaluate('[command("I bought the milk"), command("remove milk from my list"), command("milk")]'), [{'act': 'bought', 'name': 'milk'}, {'act': 'remove', 'name': 'milk'}, None])
    eq(g.evaluate('[nextTime("m1", "2026-10-31"), nextTime("d7", "2026-12-25"), nextTime("d14", "2026-12-27"), nextTime("d1", "2026-12-30")]'), ['2026-12-31', '2027-01-01', '2027-01-10', '2026-12-31'])
    eq(g.evaluate('["oat milk", "hand cream", "لبن", "phone case", "xyz"].map(guess)'), ['food', 'care', 'food', 'web', 'other'])
    eq(p.errors, [])
print('words ok')
