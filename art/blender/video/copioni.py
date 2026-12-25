# The four adverts, shot by shot: the picture, its length in frames (30 a second), the words on it. Read by montaggio.py (pictures), suono.py (music and effects) and scene.py (the phone shots).
# A shot: (picture, frames, words). Words: (kind, from, to, text) with frames counted from the start of the shot; to = 0: until its end. *word* = gold.
#   titolo: the big words of the opening · sotto: the subtitle, at most two lines · cartello: the small label at the top · fine: the closing words
# After the opening the cuts fall on the beat: 15 frames.
def tele(name, clip, frames, words, look=((1, .5, 1.0),), start=0, speed=1, side=1): RIPRESE[name] = dict(clip=clip, frames=frames, look=[list(x) for x in look], speed=speed, side=side, **{'from': start}); return (name, frames, words)
RIPRESE = {}
v1 = [('v1-poltrona', 102, [('titolo', 1, 50, 'Una poltrona.|Due amici.'), ('titolo', 51, 0, 'Uno la *perde.*')]),
    ('v1-tiro', 135, [('cartello', 8, 0, 'Si parte alla pari'), ('sotto', 6, 68, 'Stesso giorno, stesse risorse,|stesso *Consiglio* comunale.'), ('sotto', 70, 0, 'Nessuno parte *avanti.*')]),
    tele('tele-v1-regole', 'regole-it', 135, [('sotto', 6, 66, 'Il comune lo sceglie *il server.*'), ('sotto', 68, 0, 'Il resto lo decidete *voi.*')], ((1, .45, 1.0), (70, .45, 1.12), (135, .5, 1.22))),
    tele('tele-v1-lobby', 'lobby-it', 150, [('cartello', 8, 0, 'Sfide aperte'), ('sotto', 6, 62, '*Apri* una sfida,'), ('sotto', 64, 0, 'o rispondi a chi ti sta|già *aspettando.*')], ((1, .5, 1.0), (150, .45, 1.16)), side=-1),
    tele('tele-v1-modi', 'modi-it', 195, [('cartello', 8, 0, 'Due modi di vincere'), ('sotto', 6, 94, 'Partito contro partito:|vince il più *forte.*'), ('sotto', 98, 0, 'Corsa a Palazzo Chigi:|vince chi arriva *per primo.*')], ((1, .4, 1.05), (90, .4, 1.12), (125, .5, 1.12), (195, .5, 1.18))),
    ('comizio', 60, [('sotto', 5, 0, 'Una settimana alla volta:|*comizi,*')]),
    tele('tele-v1-mossa', 'mossa-it', 75, [('sotto', 1, 0, 'Una settimana alla volta:|comizi, *leggi,*')], ((1, .4, 1.1), (75, .45, 1.2)), side=-1),
    ('stretta', 60, [('sotto', 1, 0, '*alleanze.*')]),
    tele('tele-v1-confronto', 'confronto-partito-it', 75, [('sotto', 3, 0, 'E qualche critica|al momento *giusto.*')], ((1, .5, 1.05), (45, .62, 1.14), (75, .62, 1.2)), 18),
    ('v1-portone', 120, [('sotto', 8, 0, 'Alla fine la porta si apre|per *uno solo.*')]),
    ('chiusura', 135, [('fine', 8, 0, 'Chi *sfidi?*|Sfida un amico')])]
v2 = [('v2-bussano', 126, [('titolo', 1, 49, 'Non aprire.'), ('titolo', 56, 0, 'Troppo tardi.|Sei in *politica.*')]),
    ('v2-consiglio', 135, [('sotto', 8, 68, 'Un consiglio comunale,'), ('sotto', 70, 0, 'pochi fondi, *un’idea.*')]),
    tele('tele-v2-scelta', 'scelta-it', 90, [('sotto', 5, 0, 'Ogni settimana scegli|che cosa *fare,*')], ((1, .38, 1.1), (90, .42, 1.24)), speed=.72),
    tele('tele-v2-chiudi', 'chiudi-it', 90, [('sotto', 3, 0, 'e che cosa *lasciare.*')], ((1, .35, 1.1), (40, .35, 1.1), (90, .32, 1.2)), side=-1),
    ('v2-piazza', 60, [('sotto', 4, 0, 'Quello che scrivi|lascia un *segno.*')]),
    tele('tele-v2-post', 'post-it', 60, [('sotto', 1, 0, 'Quello che scrivi|lascia un *segno.*')], ((1, .5, 1.12), (60, .55, 1.2)), 20),
    tele('tele-v2-lascito', 'lascito-it', 75, [('sotto', 3, 0, 'Se non rispondi|alle critiche, *anche.*')], ((1, .5, 1.12), (75, .55, 1.2)), side=-1),
    tele('tele-v2-scena', 'scena-it', 180, [('sotto', 6, 84, 'Aule, commissioni, trattative:'), ('sotto', 88, 0, 'ogni scelta ha un costo|e una *conseguenza.*')], ((1, .35, 1.05), (60, .32, 1.12), (180, .4, 1.24))),
    ('v2-crisi', 75, [('sotto', 5, 0, 'E se le regole|non ti *bastano,*')]),
    tele('tele-v2-rivoluzione', 'rivoluzione-it', 105, [('sotto', 3, 0, 'puoi provare a *cambiarle.*')], ((1, .4, 1.08), (105, .42, 1.2)), side=-1),
    tele('tele-v2-ruota', 'ruota-it', 60, [('cartello', 4, 0, 'Nuovo aggiornamento'), ('sotto', 3, 0, 'La *Ruota,*')], ((1, .3, 1.1), (60, .3, 1.2)), 60),
    tele('tele-v2-pass', 'pass-it', 45, [('cartello', 1, 0, 'Nuovo aggiornamento'), ('sotto', 1, 0, 'il *Pass,*')], ((1, .42, 1.06), (45, .42, 1.14)), side=-1),
    tele('tele-v2-profilo', 'profilo-it', 45, [('cartello', 1, 0, 'Nuovo aggiornamento'), ('sotto', 1, 0, 'e tante novità|per il tuo *profilo.*')], ((1, .4, 1.1), (45, .4, 1.18))),
    ('aula', 60, [('sotto', 5, 0, 'La prossima porta|è la *tua.*')]),
    ('chiusura', 135, [('fine', 8, 0, 'La prossima porta è la *tua.*|Comincia la carriera')])]
v3 = [('v3-sedia', 96, [('titolo', 1, 40, 'Your friend|wants your *job.*'), ('titolo', 44, 0, 'Too late.|Your seat’s *taken.*')]),
    ('v3-scrivanie', 120, [('sotto', 6, 58, 'It’s a *rivalry*'), ('sotto', 60, 0, 'you play in *spare minutes.*')]),
    tele('tele-v3-regole', 'regole-en', 150, [('cartello', 8, 0, 'A fair start'), ('sotto', 6, 76, 'Same Italian town.|Same *money.*'), ('sotto', 78, 0, 'Same seat|on the *council.*')], ((1, .45, 1.0), (75, .45, 1.12), (150, .5, 1.22))),
    tele('tele-v3-mossa', 'mossa-en', 150, [('sotto', 6, 72, 'Pick your moves,|*close* your week,'), ('sotto', 75, 0, 'get on with *your day.*')], ((1, .4, 1.08), (150, .4, 1.2)), side=-1),
    ('comizio', 60, [('sotto', 4, 0, 'They hold a *rally.*')]), ('stretta', 45, [('sotto', 2, 0, 'You sign a *deal.*')]),
    tele('tele-v3-partito', 'confronto-partito-en', 75, [('sotto', 2, 0, 'The polls *notice.*')], ((1, .5, 1.05), (45, .62, 1.14), (75, .62, 1.2)), 18),
    tele('tele-v3-corsa', 'confronto-corsa-en', 165, [('cartello', 8, 0, 'Race to Palazzo Chigi'), ('sotto', 6, 72, 'Or race to the *top:*'), ('sotto', 75, 0, 'first one to become|*Prime Minister* wins.')], ((1, .45, 1.0), (70, .62, 1.12), (165, .64, 1.24)), side=-1),
    ('v3-telefono', 105, [('sotto', 26, 66, 'Oh. They’ve *moved.*'), ('sotto', 68, 0, 'It’s *your turn.*')]),
    ('chiusura', 135, [('fine', 8, 0, 'Who are you *running against?*|Challenge a friend')])]
v4 = [('v4-vassoio', 102, [('titolo', 1, 52, 'This is your *country.*'), ('titolo', 54, 0, 'Don’t *drop* it.')]),
    ('v4-plastico', 135, [('sotto', 6, 66, 'You begin here,|in a *town council*'), ('sotto', 68, 0, 'nobody has *heard of.*')]),
    tele('tele-v4-scelta', 'scelta-en', 90, [('sotto', 5, 0, 'You get one week,|a few *resources*')], ((1, .38, 1.1), (90, .42, 1.24)), speed=.72),
    tele('tele-v4-settimana', 'chiudi-en', 75, [('sotto', 2, 0, 'and too many *problems.*')], ((1, .4, 1.08), (75, .4, 1.16)), speed=.62, side=-1),
    ('v4-timbro', 75, [('sotto', 5, 0, 'Pass a law,|and something *changes.*')]),
    tele('tele-v4-rassegna', 'chiudi-en', 105, [('sotto', 4, 0, 'Break a promise,|and people *remember.*')], ((1, .32, 1.1), (105, .36, 1.24)), 56, .75),
    tele('tele-v4-post', 'post-en', 60, [('sotto', 3, 0, 'Win over *the feed,*')], ((1, .5, 1.12), (60, .55, 1.2)), 20, side=-1),
    tele('tele-v4-facepolis', 'facepolis-en', 60, [('sotto', 1, 0, 'Win over *the feed,*')], ((1, .4, 1.1), (60, .45, 1.2))),
    tele('tele-v4-scena', 'scena-en', 90, [('sotto', 2, 0, 'the committee room|and your *own party.*')], ((1, .32, 1.1), (90, .34, 1.22)), 70, side=-1),
    ('v4-buio', 75, [('sotto', 8, 0, 'Or tear up|the *rulebook* altogether.')]),
    tele('tele-v4-rivoluzione', 'rivoluzione-en', 90, [('sotto', 1, 0, 'Or tear up|the *rulebook* altogether.')], ((1, .4, 1.08), (90, .42, 1.2))),
    tele('tele-v4-ruota', 'ruota-en', 60, [('cartello', 4, 0, 'New update'), ('sotto', 3, 0, 'A prize *wheel,*')], ((1, .3, 1.1), (60, .3, 1.2)), 60, side=-1),
    tele('tele-v4-pass', 'pass-en', 45, [('cartello', 1, 0, 'New update'), ('sotto', 1, 0, 'a season *pass*')], ((1, .42, 1.06), (45, .42, 1.14))),
    tele('tele-v4-profilo', 'profilo-en', 45, [('cartello', 1, 0, 'New update'), ('sotto', 1, 0, 'and new looks|for your *profile.*')], ((1, .4, 1.1), (45, .4, 1.18)), side=-1),
    ('v4-bandiera', 60, [('sotto', 5, 0, 'It’s a *small* republic.')]),
    ('chiusura', 135, [('fine', 8, 0, 'Somebody has to *run it.*|Start your career')])]
VIDEO = {'politicando-multiplayer-it': v1, 'politicando-presentazione-it': v2, 'politicando-multiplayer-en': v3, 'politicando-presentation-en': v4}
if __name__ == '__main__':
    import json, sys
    if len(sys.argv) > 1: json.dump(RIPRESE, open(sys.argv[1], 'w'), indent=1)
    for k, v in VIDEO.items(): n = sum(s[1] for s in v); print(k, n, 'fotogrammi', round(n / 30, 1), 's')
