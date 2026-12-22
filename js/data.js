/* data.js — números calculados e ranges.
   EQ: equity pré-flop de cada classe contra cada classe (150 mil simulações por confronto).
   NASH: stack máximo (em BB) em que a mão ainda entra no push do SB (p) ou no call do BB (c);
         n = sem ante, a = BB ante de 1 BB. 20.1 quer dizer "20 ou mais". */
(function (root) {
'use strict';
const PK = root.PK || (typeof require !== 'undefined' ? require('./core.js') : null);
const { CL, NC, NK, C1, C2, CK, CLI } = PK;

/* matriz 169 x 169 em base 36, triângulo superior, milésimos */
const EQS =
  'ofobo6o3olohogoho3o7oaofpvmsn0mymun1ncn7n6n8neninlpso7mlmgmdmjmun8n5n7n9nfnipmo2nmmjltm2mfmqn1n2n4nbnepjnyngn0mdlllwmammn1n1n6naq2o4nnn5mnmh' +
  'lnlymcmrn7n9ncpxoinznkn2mqmclhlwmcmrn7n8pxoeoenwndn2mlmdllm0mfmundq1odo8o8nrnemzmkmcljm0mfmwpiogobo8o5nwnen2mlmilzmbmvpnojofobo6odnvnjn2n0mk' +
  'mimzpsopokogoboeodo0nlnjnjmpn1pxotonokogoioeoio2o0o2o9mujujsjnjsjqjnjpjcjjjmjtek9jjtjsjnk9k5k3k2k7kekgkkkyl1cshmhlhyi6ieibifiiininkvkxiecsh6' +
  'hkhri3iciaidigijkukvici1csh8hhhohziaiaieiikyleisiei2d9hhhehnhyiaibifkwlaiyimiaicd6h3h9hlhzidicksl8jaiwiji6hsdagyhchohzi9kvlbj4j3iqigi4hsdagy' +
  'hbhni0kilcj7j5j6irigi3hsddh1hdhrkolijcj8j4j6iuiii5hvdihfhxktlmjfjbjaj6j7isigi6iedlhxkxlujjjfjbjaj6j7iuilioipdxjojnjljljnjlj9jfjhjl8b8ujuh6h4' +
  'hehphlhhhjhmhshtelkz9jjfjcjvjuk5k1k6k8kfkjkuhzkncphbhnhvi5icieihijipkrhtkhi3cuhbhihri1icidigikkti8l2ifi2d5h7hfhohyicibidksigkxioibhyd7h5hahm' +
  'hxidibksiflbj0inici0dch3hehri2ihkqial8j7iwihi0hrddh0hdhri2keiblbj7j8iriei8hrdfh3hfhskhiilgjdj8j3iuili6htdjhihxkoimlnjdj9j7j7iziji9icdthzkpiq' +
  'lsjijhj8j5jbiximipitdzjfjfjfjejiizj5j9jf8e8ygdjrh5hjhrhlhmhkhohthv8fh68vjggsh4hghohmhihphqhtelkzkk9kj2jijgjsk4k3k8kdkkkihzhmk3cshdhkhui6igif' +
  'iiimkoici0kri5d3h7hehrhzidiciikmili8kmibhxd5h4hdhphzidifkfifigkzili9hwdah7hehqi3ifkjigifl9iyiki4hxdfh3hjhsi5k5ieidlbjbiviii8hydih3hghrkaikig' +
  'lgj9j8iuikichvdmhjhwkdimillkjdjaj8ixini9iddui2kfiqiqlqjjjaj7jaj1ikiqiue0j9j6j4j2itirixj18i91gfgfjqhlhvhohlhphqhuhx8jh58yg5jehahghohkhnhrhshv' +
  '8qh6gv8wizgxh7hfhnhohphrhvelkxkjk09pj8j4jgjrk7k8kdkgkdici1hrkad5h5hghpi2ieihilk8ikiai2k9i0d2h5hfhti6ieihk7ijini8kmibhzdch4hihqi7ihk8ifidihky' +
  'iii6hxdhh7hhhti5jwikiiihleixilichzdnh6hlhvjuijiiiilfjbiyioi9hzdqhkhwk0ioimillljbjdj1iniciedxhyk4iqiriplpjej9jeiyipiqive3ijiiiji4i7i9ib8c8wg0' +
  'fzfyjqhhhbhah9hghdhk8igs8sfmfpjdh6hfh7hahehghi8ogpgg8rffj0guh3hdh9hehghg8wgpghg78qikgjgth1hbhchehhelkykjk4jn9biuj2jcjuk9kakfjniei2hphcjtcsgz' +
  'hdhni3igidjji6i9hyhmk7hucwgzhdhri3igjji3i2i4hvkji3hrczh1hehqi3j3i2i4i3i3kzihi4htd7h4hdhrj8i9i6i6i8lgiwiki6hydghghvjai7i8i5i7lhj9iyiki7iadmhv' +
  'jficiai9ialmj9jciyiiiriqdrhyhxhghkhnhp8c8ufsfufqg8k3hfh9hbhfhghk8lgk8wflfmg1jqhhhdhchdhjhi8pgkgd8wfeftjeh7hfhahdhkhi90gkgbg38ufjixgvh4hdhdhg' +
  'hf9mh2gugkgb91irgpgvh6hihhhjellakvkijzjr9gisj4jijwkckbiyi9iai0hlhhjscwh2hghvi8ikiwi5i5i5hvhqk5hud1h3hfhvi5ihi4i5i3i9i0kki7htd6h6hhhuiii6i7i5' +
  'i5iel1ini8hvdhhmhvinidieici8ieljj1iki9iedpi0inicicicidiflhjcj0imipisdyh3gngsgsgw8g8zfsfwftgbgjk4hbhghhhhhl8kgn8wfefdfwg9k0hbhbhchghj8sgmg58y' +
  'f8fmg1jnhfhahbhfhh93gmg5fx8wfefqjah3hfhbhchg9ph1grgeg591fmj1gxh6hjhehjadhegxgsgkgd92ikglgwh7hjhkellal7ktkck2jn9litj7jmk3khi2i9i5i7huhqhcjucu' +
  'h3hfhvi6hniai5i4iai0hpk9htd1h4hghvhoibi6i4i5iei0ksi8hvdchlhxhrici9i9i6ibiel6imibiddmi1huihicibieigidlmj2irisiudyfsfufug08h8ufufqfrg5gjgik4hf' +
  'hhhhhl8kgl8ufefdfvg6ghjyhahdhfhg8rgig48reyfffsg3jxh7h9hbhc92gjg4fp8uf9flftjjhdh9hbhd9rgyglg6g090fgftjch3hihghhachbh0gjgdg790fiiwgth4hfhfb7h8' +
  'hagtgngkgb93ilgjgvh9hhell9l7l4kpkcjyjl9jivj8jnk3gni8i5i1i3hwhmhdjxcwh2hfhugribi8i1i3ichxhqkchsd2hghtgqici8i3i2i8iai2kui9ibdihzgvieibi6i7i8i9' +
  'ifl7inioisdsfcfdfc8t98fyfwftgbglgkgkk4hrhshu8vgq9afjfgfxg9gkgik2hphshs96gogc9bf5flfwgbghjwhkhnho9gghg8fv96f7fkftg2jwhjhihoa7h2gogdfx9gfgfrg0' +
  'jnhmhqhpasheh1gogag89hfifujahfhnhnbmhchch1gngjg99kfjizh6hghvcnhehahagugrgigb9kikgxhbhmellbl7l4l2ktkdk1jpa4j9jok3g5imijihiciki9hzhskcdchui9g7' +
  'ioikigidihikibi5ksiodmidgaiqilijifiiihioigl8j3j5dveoer8n96g0fvfqg3gfghgigtk5hshv8rgr95fifgfrg4gggagrk2hqhr91gngb96f6fiftg4gggnk0hmhp9egjg8fw' +
  '97f5fjfvg2gnjvhjhl9zgygmgafx9df7fjfsgbjyhkhmaqhbgxgmg7fz9ffcfmg4jkhohlblhah9gwgkg8g29gfeg2jbhdhqcjh8h8h7gxgkgcg89gfpiyh7hjd3hkhhhfhgh6gwgsgh' +
  '9cj1gyhdellcl8l3l1l5krkgk2k1a8jnk2ffinikihidieihi8i2hrktdkibfiioimihifididikici3l8j7duen8j93fxfvfsg3gcgcgcgqgsk7ht8ogo90fhfffsg2gegbglgqk4hn' +
  '8xgmga94f3fhfqg0gagjgok1hp9bgjg6fs92f5fffqfygigkjyhja0gyglg9fy9cf7flfqgegljyhkanh6gvgig4fz97f4fdfvgajxhhbjh5h4gsghgbft9ffaftg6johncih6h1h3gq' +
  'gkg5fz9gfnfvjbhfd1hjhfhahch6gngmgb9afnjdh5dthlhhhfhbhhh0gxgpgg9hjgh8ellflal6l4l5l3ktkdkgklafk5fdikijifidigicihi9i1i4ladp8c8yfxfufqg4gdgagagm' +
  'gpgrk98kgo8yfgfffrg3g8g6giglgrk48rgmg990f3fgfqg0g8gigkgmk295ghg6fv90f7fhflfvgfgggkjz9ugxgkg8fw97f8fhfpgaglgmk0akh5gvghg6fw98f4fefyg8gljxbfh2' +
  'h0gpgeg6ft9aewfmfygbjyceh1gvgygnggg5fp99fefpg1jmd2hdhchbh8h1gngcg299fkfxjodohkhhheh9hch2grgeg99gfzjsduhmhjhghcheheh1gugpgq9njuellhldl8l8l7l3' +
  'l4krkukzl0am8ejjjfjdjyjujsjujxk1k8kcknkrc1gygvh7hghqhkhrhuhxi0kokoi2c0ghguh4hchkhnhqhuhzkhkmhxhjc1gjgth1hahkhnhqhskll6i9huhjcggrgngyhahnhphq' +
  'kml4iii3hthtcbgbgigyhahohmkhl0ivihi3hohdcig7gkh0hahnkjl0inioichwhkh8chg9gnh0hek7l4iuiqioichzhoh9ckgagph0kdlaiwitiriqidi0hmhacsgth7kelfj1iyit' +
  'iripidi1hohvcwh7kmlkj3j0ixiuiririei5i6idd6nxnunqo9ojogogokokonotjxpdmtmumrmvmynan7n5nbnengjtpao0mnm9mdmimvn7n1n6nandjrp4nwnemklxm2memon1n0n7' +
  'najypoo0nin2mflrlzmbmmn4n2n8jxq1o1nmn5mumglnm0memtn9n9jspyognyngn0mqmeljlwmbmtnajwpxococnungn3mnmclkm0mhmxjipyoco8o7ntnfn0mkmdlkm0mfjmq1ogob' +
  'o8o9nxnfn3mlmjm4mijoq6olohoco9ognxnkn2n6mmmojtqaooomogofoeoeo3nknpnsmqjpjmjnjpjpjmjmjqjtjy88el9sjojmjok4k1k0k2k4k9kdc6ktkvcuhohui4ibinihikir' +
  'iwc6krkpiecuhjhsi2ibigikinirclkskyioidd7hhhmhri2idieiictkzlaixili8djhmhihri3ififcqkul8j5isigiedmh3hghqi6igcqkpl5jhj4ilichydoh3hfhqi4cjksl9je' +
  'jciwiki7hwdqh5hihtcmkwlcjgjcj8iwilibhwdyhkhycml1lijkjhj8jciyimibiee0i2cnl4lnjnjmjajcjaj0iqioiue8jfjgjhjejgjfjgjnjqba8g8xjoh4hhhphxhvhrhuhyi1' +
  '88elks9vjajcjrjpk0jzk4k8kec5kihwkecthlhui3icimikirircjkliakjied6hfhkhwi5ihigikcokmikkxini7dghahlhri2ihihcokkiqkvixici0djhbhfhqi3ihctkninl8j5' +
  'ipifi0drh8hkhui8cpkjiml5jhj0ili7hyduh7hihvcmkniplajijaiwikiehxdyhlhvcqkrirlejijajcizipiaife5i1cqkxj0lkjojgjbjbj4ioiriwebj7j9j5j4j5j6jbjebg8h' +
  '8zgbjnhjhthyhvhwhyhzi3bf8nh58zj9h6hfhmhwhvhvhyi38aelkrkd9xj2jejbjqk0k2k7kacmkeidhyk4d2hjhnhwi6ijiiilcpkfiliakki9dfhahhhvi5ihihcskcitijkjihi3' +
  'djh7hihsi7ilcwk9ioisktipici0dqh9hjhxi7cskbiqipl8j1ipibi2e0hahohxctkbiqipl8jdizimiei3e1hlhycvkhiuiuldjfjfj1ipieige7i3cwkjizizljjhjejfj3isitiv' +
  'edipipilijilioiub48g8vfufvjmhhhohjhihmhmhqb08ngl8tflj8h4hdhmhjhjhlhpav8xglgb8siwgsh3hahjhlhkho8aelkrkcjw9mj4j1jejnk2k3k9c9jtiahyhmk6d2h5hghr' +
  'i6igifc9jpiji6huk3hxd4h3hehsi2igcejnicigi3kgi8hwdah3hihui5cbjlibicibksiji7hvdhh6hehtcgjqifificl9iyikichzdrhlhxcgjrifigielajciximi9iddwhwchjv' +
  'ikiiihlfjdjaj1ilipiqe4hvhuhrhshzhzau8f8sflfhfyjkhhhah9h9hfhfaq8mgc8nf9frj7h5heh8h7hbhdan8wg9g08qfhiugrh0h9h9hfheb19jgpghg98wijgkgsh1hchfhe7y' +
  'elkskbjxjo9fipj0jajqk5k6bvj0ibhyhlh9jocqh1hehoi3idbziui4i5hwhlk3hsczgzhdhsi2c0iti3i1i4hukfi1hsd6h1hchsc1iti3i4i0i5kuigi7hsdfhkhuc6ixi7i6i7i8' +
  'lciwili5icdrhyc6izi9i9i8i9ldjcixikikisdwh4h0h3h2h8av8i8pfffdfvg7jzhbhbhchehiax8og78tf4fog3jkhfh9hchfhfat90g4fy8rfeftj8h7hdh9hchgb59hgnggg68v' +
  'fnisgxh3hfhehib4ach0gsgkgc93ikgngxh9hkhk80ell5kqkajxjm9kipiyjbjuk7c2i2i7i6hvhlhgjpcxh2hhhti8c0hyi4i6i6hxhpk1htd7h3hdhtc1i3i4i5i5i8i1kgi8hwde' +
  'hihwc6i4i7i8i8i6iekxini9i8dqi0cei9icibi7i9ieldj0inipiwdyg5g8gagbb08j8vfgfcfxgagkjxhchfhghjax8qg48qf0fgfug6juhbhchaheax92g3fr8sf8fmfyjiheh9hb' +
  'hfb99mgng6fy8yfifpj4h4hfhehebaaeh2gmgdg994fkixgwh6hjhgb5b6hbgxgqgiga95ifgkgwh9hl81ell4l2klkajwjj9oipj3jfjxbzh2i9i3i6hxhphcjpd2h3hfhuc0h3iai4' +
  'i4iai1hpk7hudahkhvc6h6ibi5i6i7ici2kmiai9dmhwcah8ibi8i6i8iciel3ipisitdvfdfhfeaz8g8xfgfdfsg5gighjvhihjhkau8tg58uezfhftg6gejuhehehiat8zg3fq8qf2' +
  'fefrg1jthchchdb89ngjg7ft90faflfvjdhfhcheb4ajgygmg7g599fhfrj5h8hkhgb1b6hagwgigag699fhisgvh8hhb2c8hahbgugngfga99ihgpgzhc7weml3kzkykjk9jtjj9uiq' +
  'j4jmbpg6ibi8i2i8i0hqhijrd4hihwbtg9idi8i6i5iei3hvkbiddhhxbyg9ifiai8i8idiei7koipisdpenesau8d8rfefcfog2gegegjk1hhhkat8mg58qexfdfsg0gegejthfhgas' +
  '90g2fq8sf2fdfrg1gfjrhchfb39kggg1fs8vf4fffqg1jsh8hcb5aegwgig7fv94f9flfzjhhhheb3b8h6gugig3fz96fcfoj3h4hib1c8h7h6gtghgcg399fiitgyh8apd2h8h6h7gt' +
  'gngfg89diigmh07well5l0kykvkkk8jujk9xj4jjbpfhibi8i4i4ibhzhqhfkbdehwbufkicici8i4i7ibi5hrkoitdqeoar898kfdfcfofzg9gagegik0hkaq8kg68nezfefnfygbga' +
  'gdjwhfao8vg3fp8mf3fbfpfzgbg8jvhcb39jgfg3fq8wf3fffng1gajrh9azadgtgfg1fx90f1fbfpg0jrhbb1b7h1goghg4ft94f3fjfwjdheb1c4h1h4gsgig3fx96fcfnj5h5and0' +
  'h6h3h5gtghg7g39bfgivgwandrhah6h3h6gtgnghg69fiyh17well5l1kxkyl0kkk9jxk0a1jnbpfhiei9i5i6i4i9i1hnhskrdlao838kfdf8fnfyg6g8g8gfgfjzan8gg28if0fbfl' +
  'fxg6g6gagejwak8qg1fn8kf0fdfhfwg6g8gbjsb09fgeg3fr8rf4fafjfvg9gajrazaagpgcg1fv8zf1fbfqg3gejuaub0gxgmgag0fs8zeyfcfmfyjoazc3h0h1glgbg4fm96f5fifv' +
  'jhalczh5gxgwgpgeg1fv9afaflj7aodph6h2h0h2grgegag09dfqj9aodthch6h3gzh4gngmgdgg9jjc7reml6l5l0l0kzkxknk8kckha7kp8fj2j0jmjfjujsjxk2k5k8kjhhkabzgl' +
  'h0h8hhhphohthvi2khhek7hmbygkgqh4hehqhphuhxkihrksi0hlcjgggpgyhahlhohqkfhzkpi7hshicggfglgwhbhlhokehyl4iii5huheclgcgph0hfhqkdhtl0irifi1hmhbcngc' +
  'gmh0hbk1hvl3isiqibi1hqh8cpgegph2k5i0l8ixititiei4hmhdcwgth8kai2lgj2ivioipiii0hqhtd2h9kgi7lkj2iziuirivifi7i9icd98qjfjejhjwjrjnjrjujyk4b7kjklc3' +
  'gxh8hhhqhyhwhyi2i6b6kgkjhyc2gsh3hehmhyhxhzi3bnkhkni7hucfgsgxh3hdhrhphubskml3iji5hvcugvgth1hghshubskkl3iuiehwhxctgfgrh1hhhubtkekyj1ioi4hvhecx' +
  'gfgsh3hgblkikxiziyigi4hqhcd3gegrh5bokml5j2j0ivifi4hqhfd8guh9bqkql8j6j3iuiwiji7hshxdchebrkuldjbj5ivixiviki6icifdlndnbnqo5ohofoeohokopjzjvosmq' +
  'mqmtmtmyn9n3n9ndnhjsjqonnumpmamdmimtn4n4n8nck1jzp6nxngmjlxm3mcmrn5n5najwk1plnyngn0mglplymbmtn8n7jwk3q0o2nkn4mtmhlom0mgmwncjyjxpvofnxnin2mqme' +
  'lilymhmxjijypvococntnen4mlmdljlzmgjlk1pzoeo9obnxnjn5mlmjm4mjjpk8q2oioeodoeo3njn3n6mnmojvk9q8oooiohoeoko2njnpntmqjgjgjfjjjhjgjjjmjr8p8eela8jk' +
  'jljmk2k0jvk1k6k9ccc5kikmd2hxi5idikiwiviyj3cucnklkpirdchmhti6idipioisczd0knkviyiddlhmhrhyiailimd4d4kplaj7ioide0hrhnhyibipd5d6knl7jgixijiie2hb' +
  'hohziecxd3kkl3joj7ipigi2e5h8hmhxd0d6kol9jqjjj3ivihhye8hni1d1d8kvlcjsjljhj5itifijeii4d2d9kwlijyjpjgjlj8isitixekj6j7j9j7jajbjdjfbpbg8o95jhhkhp' +
  'hzi6i3i9iaid8q8iemkladj8jbjojojzjzk3k9cwcnkcibkddchmhwi6idiuisivcyd1kcimkjifdnhjhri1iciripd5d7keivkuipiedxhfhphzibind6d4kbj2ktiyihi8e3hdhoi0' +
  'idd4d9kbizl7j8isiii7e9hbhni3d5d5kdj0l6jnj4iuifi7ebhpi1d5dakhj4ldjmjij6iuihiieki7d5dakmj9lhjrjijjj7itivixeoipirioikiripivbdb18p8vfvjihdhmhvhq' +
  'hxhwi0baay8vgl8vj5h3hahmhuhthwhy8s8helknk8a1ixjcjajnk1k2k7cicljsi5hvk3d4hghkhwi7inimcocojuigi5kfi9djh9hmhxiailcpcnjqiqidkgifi0dmh7hjhwi9cmcs' +
  'joimimkqipici0dshahkhwcqcyjuioiql7j4ipidi2e1hohzctcxjuiqiqlajhj1isibife8hzcqcxjyititldjhjfj3inixivegi0hzhxi0i2i4b2aq8p8tfifvjihfhmhjhlhnhoay' +
  'an8xg78vfpj6h5hchlhlhohnbdb29kgrgg8yirgvh3hbhlhpho8g8jekkmk9ju9uj1ixj7jnk3k2cecbj3i8hwhlk2d7h6hhhri7iicdcaj1ihi5hwk1hyd9h3hghvi7caceiyiaidi4' +
  'kci9hudhh1hjhucfcij2ididihktiliahwdnhkhvcicnj4iiijijl8iyioicigdyi1ciclj4iiiliilajej3inioiue4gzgzh2h1h9avaj8k8of4fmg0jehgh8h9hahfaoag8vfw8pfa' +
  'fpj0h3hchbhchfb0at9hgbg38tfjiqgth1hehbhfb1b2a7gsggg991iegjgrh3hehi8386ekknk8jvjj9likiujajpk3c2bzi1i8hxhlhbjocxh1hfhqi5bzc3hzi3i7hshjjyhud8gz' +
  'hehtc4c7i0i3i5i8hxkei7htddhfhwc9cci4i6i4i6i8ktimi8i9dohxc9cei8iai9i9i9l9izimipirdxg7g7g8g9axan8m8pezfgfug7jshbhchhhhayal90fp8qf8fmfyjhhhhbhc' +
  'heb9az9jg7g18yfgfpj3h7hhhehgb7b8aaglgdg794fqipguh7hhhgb8b5bagygtghgc99ifgoh0hchl8686elkzkkk6jsjj9sigiyjcjtc4c0h2i5i7hyhmhgjld2h2hghuc4c5h4i6' +
  'i7i9i0htk2huddhghwcac6h6i8iai6iai5kei8ibdkhvceceh8i9iaiaiaigkyioiriqdxfefefgaxaq8q8vf0fifug6gijthhhihjauak8zfq8pezfeftg3jrhchdhgb7b19mg8fr8y' +
  'f7fofujbhfhchib6baaaglg7g095fjfrj0h5hhhhb6b9bah1gggcg89dfniph1hahmb7b5c6hagwgpgfgb9ciegph1hc8188elkzktkik4jsjf9xikizjcbuc3g4i9i6i8hxhrhgjmd9' +
  'hkhxbwc5g7ibi7i9ici6htk2ibdlhybzcbg9ifi9i9iaihi4kjipiqdseqeratak8m8qf2fdfrg1gdgfjthhhjaual8wfr8sf2fiftg4gdjshdheb3ax9hg4fv8sf3fefpg4jphbheb7' +
  'b8abgjg6fr91fcfmfvjahehdb6b8b9gwgkg6g49bfgfrj2h8hjb5b4c5h6gwghgdg59bfiiqgwhcarazd4h8h7gugogig79eidglgx8084ell2kwkskgk5jqjfa0j2jgbuc1fiiai9i5' +
  'i7i1hrhfk4ddhxbxc6fkici7i5i7igi1hqkiiqdsenaqak8j8kezfefmg1gbgcggjuhiapag8sfp8mf3fbfpg0gcgejqheb5aw9fg5fr8wf2fhfrg0gdjnheb0b4a5ggg2ft90f2fdfp' +
  'g0jnhcb5b7b8gtghg7fu95f9flfyjfhhb4b2c4h4gtgig4g099fcfrj1h6arb1d0h6h5gugfgcg49bffiogwaraydrh9h6h4gsgqgeg69fiugx7y81ell1kzkukukjk5jrjya3jjbqc2' +
  'fhiai7i5i3iai0hmhrkndlamab8d8iezfcfmfyg8g7gbgfjyakae8pfp8lf1f9fifwg8gagdjtb1ar9cg3fr8rf3faflfygagdjqb0b5a6gdg1ft8wf3fefmg0gcjnb0b0b3gqgbg3fv' +
  '92f1fdfrg1jrb2b1c3h0gngeg5fq97f4fkftjeaqawd0h1gzgrgeg6fw9bfafkj1araxdph2h2h3grghg9fz9gfqj5atazdvh6h3h3h5gsgngdgh9mj97x83eml1kzkxkukwkjk4kake' +
  'aakqk88jioj7j6jhjsjtjyk4k8k9hih6jubygnguh4hdhwhthvhzkahvhhkdhnceghgqgzhbhphphsk7i1hrkchyhhcggdgnh0hchrhok3hvi0koi9hthdckgggsh3hehuk8hzhyl4ii' +
  'i3hnhfcqgdgrh5hhjrhxhvl0iuidi1hrhdctgdgrh1jxi1i1l7iuivigi5hqhdczgwh8k4i5i7leizititigi4hshvd5hek4i9i6ljj5ixiviwiii3i9icdckk8uiyj3jjjhjqjojujz' +
  'k3b3kbhfk5c3gyh5hghoi0hzi4i6bmkahqk7hycegqgwh6hihththvbtkbi0koi7hrctglgyh4hehshvbrk8ibklifhwhkcxgkgoh0hfhtbwk9i9l0iri7hzhkczghgth8hjbsk7i5kv' +
  'iziii3hqhid4gggvh5bskdi8l3j4iyiii3hwhgddguhcbtkgiel7j7iziwiji9hrhydghabukkihlbjaizixixioi8ibifdq9ajajajdjrjqjmjtjxk1bib8k9kfcahahfhrhxi8ibia' +
  'ifbzbpkakgifcmgwh5hhhni1i4i5c2c4kbklighycvgxh2h8hmhxhxc9cckdl1iuiahydch0gzhahpi2cac7kbkyiziii4i3dcgkgvhchoc2c6k7kuj9iqici0hmdhgjgwh7c6c7kbl1' +
  'jej6inibi1hjdkh2hdc6cakil7jij7j1iriehwi1duhgc8cbkllajmj8j3j6isicieijdzmsnbnro2ofoaofojomjvjsjoo8mtmpmpmqmwn6n7nbngk0k1jvopntmnmemdmgmtn8nanc' +
  'jwk3k0p2nunfmmlwm0memtn9nbjwk2k3pjnxnhn0mhlqm0mgmwnck2k3k4pxnznjn5mumglnm5mjn1jijyjzprodnxnin2momalilzmfjlk2k2pvoeodnynkn7mmmjm4mkjpk6k7q0oi' +
  'ofogo2non3n7mmmojskbkcq4onokogoio6nknnnsmqj4j8j8jcj9j7jejh968u8jelaqjjjijnjzjvjwk1k9d3cwcnk8kmdjhyi4igimj1j1j4d7dbd2kcknirdthpi0i6ikiwixdddf' +
  'dfkdksj0ike0hqhui3ihivdndkdkkhl6j9itikejhthwi7ihdedkdlkfl5jmj1ioineihhhri5dgdkdlkdl6jujcixioi7eohsi8didmdkkil9jxjrjbj2inimeri7didmdmkplek0js' +
  'jpjeiyj0j3ezinioirimititiwbkbbax8x8zjchdhlhui5i5i5i9988x8kekkfafj5j6jkjhjxjyk1crctckjoi4k5dfhnhti4iiiuitcwczcyjqifk9iddmhlhpi2ieiqd5d5d3juio' +
  'kqipice1hghri0ied2d1d2jpivkoiviji6e2hghmhxd2d5d6juizl4jbivili7edhsi1d2d8d7jwj1l6jnj7iuieikeii5d4d6d6k1j1lajojnj8isj0ixeli3i4hzi3i6i7bbb0aq8z' +
  '8yfxjbhdhnhrhshyhybqbdb39kgn94j0h4hchkhvhwhy8s8w8kelkgk1a7iuj7j5jkjyk0ckcjcjj3i5hvjxdahghli0idiocucqcqj3ihi5kai6dnh7hji1ibclcqcnj4ioiakaidhz' +
  'drh7hkhvcpcuctj4imiqkqirichze1hohycxcycxjbirirl5j7iticiie9i3cvcxcyjaisitl8jhj7ipiuivedh9h6h6h9hbb2asah8w8ufifxjchbhohihkhnbhb9at9gg88zfpixh5' +
  'hchnhlhqbcbcb3a5gngh95inguh1hbhqhp8g8j8melkgjzjna0ixirj6jnjzcicecei9i6hwhijyddh4hhhui9cccfcei5iei5htjvhxdgh4hghtcfcfchi6iciii5kbibhvdphghvch' +
  'clcji7ififijkqiri7iddyi0cncocnieijikill7j4ipipiue8g4g7g5g8avaka98s8of7fkfwj9hehchbhfb8avak9hfv8tfbfnixh2hfhdhfb6b3ata5gag08zfgingsh4hghgb5b3' +
  'azb3gnggg597ibgggvh6hi86888aelkfk1jnjd9qidivj9jnc2c3bzh0i8hxhlhcjid4h3hfhrc6c4c2h1i5i7hwhojzhuddhfhuc9cac6h3i7i7i9i1kci7i7dmhtcecdcch5i7i8i6' +
  'ieksiiioiqdvfcfdfgatalab8x8rf1ffftg6jnhchghhb9b1ar9kfu8yf9fng0j9hhhhhhb8bbaza9g6fx92fefriwhbhkhib8b7b8b5gkgbg59bflikgzhahkbab9b4c8gygrgjga9h' +
  'ibgth2hc85888celkrkck1jkjc9xifisj8bxc6c3g7i9iai0hqhjjidchihubzc9c5g9i7iaidi4hvjviadkhxc2ceccgciaibicihi7keioirdvepesatalaa8y8qf2fefsg3ggjohd' +
  'hgb3axal9ffq8teyfgfqg3jlhehbb5b9aya7g6fp92fbfjfwjbhghdb6b6b6b4gkg4fz9afifoiuh4hib9b7b6c8gwgjgdg89ffiingzheavb5azd3h8gygngega9ji7gngv838888el' +
  'ksktkdjzjnj7a2ivj8bxc7c4fii6i4i9hzhshdjvdhhxbzcbc9fliai6i9ici5hrkdiqdteoaoaia78q8mf2f9fpfxgggejmhgb4axam9dfr8tf4fefrg3gfjlheb2b3ava3g0fo8xez' +
  'fefpg1jlhab4b6b4b1ghg5ft97fafkfxj8hgb9b6b4c6gwgig2g29dfffqiyh7aub0azd0h6gvgggbg59fffikgxaub1aydsh7h8gsgmgjg79kilgy828787elkvkskrkbk2jkjqa5jc' +
  'bvc8c5fiiai6i3iai0hnhnkgdnapafa48m8jf2fafkfxgbgcgcjqb1atai99fo8oeyfafnfxgbgcjob0b4ata1g2ft90f0fefmg2gcjkb0b1b0azgdg0fq90f4fafnfzjhb6b3b1c5gp' +
  'ghg3fs9af6fkfxj9arb1b0d0h0gqgig2fy9cf7fkiuasb2azdsh1h3gtgdgcg39ifriyawb2b0dth5h4h5gpgogcgf9oj27z8485elkwkukskokgk0k2k8acklk6jp8kivisj4jgjvjy' +
  'k5k5k0hxhkh8k0cdgigth2hghthshzjxi8hthjjwhjcggignh2hhhshtjui1i1hqkchthgckgggth4hjhujwhxhwhykpi4hphdcqghgrh5hfjji2i2i0l4igi3huhhczgjgwh7jji1i3' +
  'i1l6iwigi5hshid4gvhajni6i6i5lciwitiki7hvhwd9hcjsi9i8i9lij0iyiziliaiaiedgkfk38visj4j3jejsjrjwk3bok3hxhijtcfgrgzh9hihthwi2bsk2i2hukbhuctgkgth6' +
  'hihwhybtk0igi1k7hxhkcxgkgsh7hhhwbvjyi8i8knichvhiczglgth9hlbxk0i9i9l0imi7huhnd9gkgwhcbwjziai9l0iziji6huhjdegxh9bwk6ieibl5izizimi7hzhxdkhcbwk7' +
  'ijigl9j4izizinicidihdrk99diyizjgjdjojrjvjzbwbrk1htk2cmh1hahhhti3i5i8c3c3k0i2k8i0cxguh1hahoi1i1cbcak2idklibhvdagph0h9hpi1cccak0iokkiii3htddgo' +
  'gyhbhnc7cek1ilkziuiei3hqdlglh1hdc9cak0imkwj9iqibhzhndpgzhdc7cck3inl2j9j5iqibi1i2dwhhc7chk9irl5jej5j3isihigike29rj7j8jcjrjojojtjzc7c1bujzkfcv' +
  'hdhjhti0ididijcdcgc6jzkdidd4h2hchihyiaiecgcicjk1kkimi4dgh2h7hghui9crcscok2kyiwidi3dth3h6hlhucjcpcrk0kvj7imiai7dugqh4hjcncocqk2kwjjizihi6hqe2' +
  'h6hjcmcqcpk6l4jijeizioi4i6e8hlckctcrkcl7jnjejbiyijikioedmvn8nnnzoboeoeoik1jzjxjpo8msmompmrmvnancnejyk5jzjvomnsmomamcmgmunbndjwk0k3jyoznvnfmk' +
  'lym2mgmwncjzjxk2k2pfnwnhmzmilqm2mhmzjkk2k3k3pto0nkn4mtmillm3mljmk1k3k3ptojo2nkn7mpmhm3mjjnk3k5k9pxogoho3nnn5n7momojuk9kbkbq1ololoko4nonpnsms' +
  'imininiritiuiz9k9c8z8relauj9jajfjsjrjujyd1d2cvcmjpkddjhwi4ieioj1j1d8d5d7d1jrkeipdvhqhxi9ilizdbdbd9dcjskkiwije3hnhwi6igdddidjdijwkxj7ipiiejhr' +
  'hqi4dfdkdjdhjykyjjj3isijenhti3dfdjdidjjxl0jwjej1imileri6didldkdkk2l4jwjqjeiyj0j1evhzi2i4i5iai9bybobfb49k99j3hchkhsi6i5i5989a908selk8akiwizjd' +
  'jejtjtcrctcscmj1i5jxdihihui6ijiwczczcyd1j4iek0iddthjhqi2ifd2d4d6d5j6inkhipiae6hdhqi2d4d9d5d6j2iykkiyiji5edhshyd7d9d9d8jdj0l1jdizikijeli4d5d8' +
  'd9d8jcj1kzjrj9iuiuiyeoh9h9hdhchibqbfb4aw9i93ftj1hbhlhvhwhxbnbrbfb4a6gl9aish2hahnhxi08v8z908relk8jracioiyj1jfjucpclcjcmi7i3htjodihghli1iecpcs' +
  'cpcti9idi3k1i7dwh6hlhycqcscqcticitifk4ifhydyhkhzctczcucuidiniskliuidiee5i4cxd1d1d1ijiuisl0j9iqirixehgcgcgcgfbjb8avam9k8zfiftj3hbhnhmhnbhbib4' +
  'aua5g895fnirh1hehphobfbebfb4b4gmge9aidgqh4hchr8k8n8m8telk7jujfa4ininj4jjcgchcfceh7i5hthjjqdjh2hihschcicgcdh9iii5hxjqhudnhjhwcjclckcihbifiji8' +
  'k9i9i9duhvcpcrcnclhcigifikkpipioire5fcfbfdb6b0aoaa9g8vf5fkfxj3hghfhfb4b9avaoa5ft90fcfoiph6hghjb3b3b4avb1g9g296feidgvh5hkb7b4b4b5c1glgfg49ci4' +
  'glgxha868d8d8hekk6jtjej49zi7imj1bxc5c1c0g4iahwhnhej8dbhhhuc1c9c9c6g7i5ici1htjni8dkhuc4cdcbc9g9i7i8idi0k4inimdvepesb5ayakac9b8qeyfffpg2jhhchd' +
  'b7b8ayapa5fo91f5fifzj4hhhfb5b9b8ayaxg6fw94fbfriqh6hibab6b8b6bzgigag39cfjidgvh9azb7b5b4d7gvgpgfga9li1gmgx878d8c8delknk9jtjgj1a4imj2byc9c7c4fh' +
  'i5i9hzhohfjsdkhsc3cbccc7fji5i7ifi1hrk6iqdueqb5avalaa9d8tezfefqg4ggjghfazb3auaka3fo8xexfefog2jjhbb4b6b6avayg2fn94f7fifvj1hdb9b5b3b6c1ghg6fw9a' +
  'fdfpish3azb7b3b1d4gugggdg69hfcidguazb6b4b1dth6gtgpgeg79niegv848a8c8delknklk5jtjijja9j2c0c9c7c5fgi8i2iahzhnhmk7dqb1asaha7978oeyf9fmfyg8gcjhb0' +
  'b4ataja0fq8vexfbfqg1gfjgayazb0apatfyfn8zeyfdfog0jdb5b5b2b4bwgdg0fn99f7fifuj1azb6b4b0d2gpghg3fz9gfafmiqb0b3b2b1dqh6gugcgag19kfmirb0b4b4b3dth5' +
  'h5gsgkgbge9piu848b8a8eelkqkmkkk8jvjujyafklk5jpja89igipj0jijzk0k5j9huhhh5grjkbxgfgph1hchphqj7hohrhfh2jxhbc2gbgph3hfhrj4hkhlhmh9k9hnhbc9gbgqh0' +
  'hfinhlhkhkhlkoi1hqhbcggfgnh1iuhphphphol5ihi2hqhgcqguh7iwhqhphohol6itiji1hphtcxh7j1hvhthvhuleiviwigi5i8i9d2kfk2jm8iiqinizjdjtjtjybdjfhthgh6jx' +
  'c9gfgrh0hfhphtbcjbi1hphajthgcbgegoh1hghsbfjahvhxhjk6hohecmgegsh4hgbcj7hshthukki2hphdcughgqh4bhjahzhxhykzihi4hthgd3gvh7bgjchyhyhyl0iwigi6hshw' +
  'd8h9bkjii3i2i3l6iviviki4ibicdgkajv8xinizixjcjrjujwbmbmjehphgjpcegrgyh8hli1hzbsbrjhi1hok9hsctgjgth8hihybsbrjei8hvk4i0hhctgigvhahjbobvjbi3i3kg' +
  'i9huhid2gjgvh7btc2jhiai8kyioichvhldggzhcbtbzjgi8i8l0j2iniahuhzdihcbtc1jlibicl5j2izinicieiddqk69diriwjbj7jpjpjsbtbwbojehpjxcmgxh7hghvi5i7c2c2' +
  'c3jehzk1i1cygugzhdhri3c8c6c9jgi7kgi9hxdagph2hchrc2cac5jcihkeigi1hpdggpgwhac7cdc7jhigkwivigi4hqdqh1hfc8ccccjhiikxjbitiehyi5dshec9ccccjninl1j9' +
  'j8iricijihdz9rj1izj3jijjjkjpc3c7bxbpjbk4cvh6hghri4ieidc9c7c8c3jdk5i9d4h1hbhnhziacicccecjjek8iii1djh0h8hihvcjcqcncojjkqiuibhzdwh4h4hgckcpcncn' +
  'jhkqj5iqiai5dzh4hhcjcocqcpjkkqjjj0iki4i5e5hjcocncrcojnkxjjjfixilijikeamtn5nknxofoeojjsk0jujojno8mrmompmqmyndnejpjujzjwjpolntmom9mcmjmznfjrjs' +
  'jtjxjsozntnfmllxm3mjn1jbjsjrjsjvpdnwnfmymflpm0mgjfjyjzk1jzpvo4nnn9msmnm7mmjgjvk1jxk1pvoko4nqn5nammmmjjk1k2k3k4q0okono6nmntnsmrhyi0i0iaiai99h' +
  '9l9e978xelavixj0j5jkjkjmczcxd2cucnj0k1dmhthzidioj0d4d3d4d8d3j3k2ikdvhkhzi8ijd6d9dcdadej4k7isife9hlhsi1dddgdldldjjckoj3iqifemi3i2dadidkdldnja' +
  'krjgj2imixesi4dedidkdgdmjcksjwjfitizj0euh6h8hchfhlbubybpbeb6a799iqh5hehsi4i4959c9c9690eljvamimimj7j6jmcucscscvcni3hzjldlhehri4ihcsczcxd0d1i6' +
  'i8jpi9duhchlhyd0d6d6d5d9ieijkaioi5eahli1d1d7d5d7d6idiykaixigigeei2d4d9d9dcddikiyksjfitiyivelg8ghgjgkbkbrbhb4aza694fnish7hjhuhublbmbmbfb5b5gj' +
  '9ciggwh9hkhw8u9192978yeljvjgagiaisisj9clcocnclcmh7i1hojbdih8hihwcrcxcuctcshfidi1jwi3dyhihwcscwcwctcuhgilifjwi9i9e0hscvczcxcwcyhgioiqkdipipip' +
  'ebfifhfjb9bib7ayana592fcfpiqhchohlbbbhbgb7awb0g296fhich0hbhmbdbebcbfb6c4gig79di1grh3hh8h8q8r8u91eljujgj3a7icicipc9ckcicgcggdi3hthhjddnhehsc7' +
  'cjcicfchgcihi5htjei6dphpcbcncmcncigfifigi6juioine0enepb0b5avalad9y8tf0fafqish9h9axb3b4aualavfo90f4fkieh2hcb1b3b1b1atbug4fw96fai3gph2atb3b1az' +
  'b4cxgig8g09bhrgdgo848b8f8g8nemjwjij6isa1ibiqbvc7c6c5c4fgi5hthih6jddehnc0cac9c6c6fii1i7huhhjvihdoeqawb2avaia89y8oetf7fjg0j4h8azb5b7aualatfj90' +
  'f0fffsithbb4b8b3b5aubvfwfq96f7fjieh3asb4b5b3b3cvgag3fx9bfei1grazbab8b7b4dugrgjgbg19li7gu828b8e8i8oelkbjwjkj3j7a5ipbycac8c8c7fhi1i2hwhghkjvdo' +
  'ayb4avaia89w8oeuf8fkfygaj6avb0b1apahaqfi8ueqf7fmfuj4b3b3b2b4aubufwfk94ezfffoisavb4b3b0b5cugefxfr9af9fhidawb9b7b6b7drgogcg5fx9kflihaxbab5b5b5' +
  'dth4gogjg7gc9mii828a8d8f8kelkbk9jvjgjmjmacl1kkk3joje8aieipj8jlk1k1iihshuhhh6gwjgc2gcgrh4hkhwiihmhlhrhdh8juhdc9gbgrh4hii1hnhnhnhnhhkchqhdcfge' +
  'gth6i2hphohohphvkti6hrhecrgxh8i8hwhthvhrhvlbini6hthzd3hciahuhvhuhrhwlbiwiki7i8idd9kfjyjjj78ciaikizjcjvjxaxiihthgh4gsjdbxgegmh0hehrb0ighnhqhb' +
  'h0jqhdc7gbgph5hhb0ichkhjhnhck4hmhacegbgph3b3iehlhjhkhokmi3hqhbcogrh3b9ijhqhqhphrl2igi6hnhwd0h8b8ilhshrhphol3iuiii3i4ibd7kcjujf8pilikixjdjqjt' +
  'bebdiohrhch2jtchgggqh5hjhubebbili1hohgjohhcigggth5hkbcbhihhvhzhlk2hthfcsgegsh5bfbkilhthwhzkji7hvhfd0gvh7bjbpiqi2i0hzl0imi8hthydbhbblbmiqi0i1' +
  'i2l2j0ili5i9iedfk3jn94ifivirj9jpjqbnblbnimhnhdjlcggqgwhahni1bwbvbqipi0hnk2hsd0gigvhchnbobtbvili7hujxhyhid3ghgvh7bsbzbxioi6i8kfichyhjdch1h9bw' +
  'c2c1itiaickxisidhvi0dnhebyc2c2iuibiakzj6iqiaiciidrjw9kilimj3j4jijkbxbvbybtinhnjpcsgzh5hihwi8c2c0c1c2iohvjshyd5gsh2hghrc7cacbc7iqi6k7i5htdkgn' +
  'h1hbc7c8c8c7iqigk9iki1hmdngzhccccfcdceivijksj1ihi4i5dxhhcbcdcecdiyilktjciwicifike19vipioirjbjajcc3c1c8bybsijjtcvh3hbhpi1idc9c7c9cdc4ipjti6d7' +
  'gvh8hlhxcacbcfchckiojxichxdmgsh3hbciclcpcrcqixkgipiahwe1hfhgckclcrcqcrixkjj4imi5iie3hgciclcocrcsixkjjiiyigijiheamrn5nho0ogofjpjqjtjnjhjjo5mr' +
  'mnmmmun2nijtjmjrjujojnoinsmnm9memln1j8jnjljojsjrowntncmilwm4mjjejnjqjqjtk0pfnznimxmjm8mjjljsjvjujwk2pxo6nrn7ncmmmpjijsjujwjxk3pxooo8nonpnump' +
  'h5h9hbhjhl9k9m9q9l9c9delawiiikipj7j9d4d0cyd3cycsi3jldphmhvi5ikd1d5d1d6d8d6i6jniddyhehpi0d7d9d9dcdednibjwiqi5eahuhzdhdjdjdldndqijkeizikileqia' +
  'dhdididldmdpikkejfiuirj8etg8gggkgmbybubybnbfb7b49bibgyh9hohz999b9g9j9e9cemjbari7ibititcucvctcvcwcsh5hqj4dph9hlhud2czd0d0d1d6hci2jdi0dxhjhtd9' +
  'd4d8d8d9dbhiigjyibieeehvd9d8d8d9dadchiisjyirimioeifgfpfrbnbmbqbhb8b2b299fhiah1hfhqbmbobpbqbhbac3g79chvgsh5hf8v8z94979f9deljcj0aghsiaiacecnco' +
  'cmcocsgchuhkiudmhhhqcmcxcycuctd1gmi7hwjeibe1hqcmcvcxctcuczglili9jhikije6euewbababfb7axaqaw8zf6fgich2hfbebbbbbbb4azbwfu96f9hzgth5b2bababdbcb5' +
  'cxg8fz9chjghgr8i8n8s8u919eeljgiyikaciaidc9cjcicjcicnfnhyhjh8jcdphlcacjcjchcickfoi9hxhljgifdvenaxayb4asajadap8resf5fhieh4b0azazb1atalbqff8wex' +
  'f9i0gsasayb0b0b1awcoftfk93ezhkghaub1b5b2azb9dlg7fyfn9chqgl878c8e8j8q8xeljgj2inisa3iabxc8c8c7c6caffhxhkh7h9jddiayaxayaqagacap8oeleyfcfsipb3b1' +
  'b1b2auaobqf98wetf5fjibasazazb0b2aycnfofg94ewfahyaxb4b5b5b4b9dlg4fwfl9ffghzb0b8b8b7b7badwglgbg0g69ni3858a8e8h8n8zeljvjhj3j5j5aakzkwkgk1jqj78g' +
  'ieiujbjsk6hkhshmhrhdh5gtjic1gegrh7hkh6hqhmhlhohgh7jxheccgdgsh7h8hvhnhohmhthikghrhgclgvh7h7hwhqhphohthwkyi6hthwcyhfhdi1hvhxhuhzhwlhimi9ibihd6' +
  'kskejzjhj88fi8imj2jijyb0hmhqhthfh6gxjcc7gfgsh6hib1hkhlhmhnheh7jqhdchgegoh5b4hjhohphmhqhik8hshdcogsh6b7hmhqhohnhohvkoi5hqhud0hbbfhthrhshshshz' +
  'l5ipi5i8iedbk9jwjgj38ii6ihizjfjub4b0hjhphih5gtj8c9gagqh3hjayb2hghmhnheh2jmhecfgagoh2b5b6hhhmhmhohfk3hphacogph4b8bahhhphnhmhukmi5hohqcyhcbdbh' +
  'hphthshrhtl4iki6i8ibd8k3jpja8xigifisjajrbkbibfhrhpheh3jmcogegrh9hmbebhbghnhzhphdjlhhcogbgth4bibjbihohuhyhmjzhwhfczguh8bmbpbohqhwi0i2kji9hthw' +
  'dahcbpbtbqhvi2i4i3l0ipi6ibigdjjwjh9aiaimiqj3jkbtbqbmbohphmhdjecugngyhchqbsbxbtbvhthxhmjthqd6gfgvhbbvbvbvbvhtiahyjvhzhgd9gxh9bwc2c0c2hui8ickc' +
  'iehuhxdkhec2c4c2c5i1icifktiticiaihdvjj9ki8iaitiwjbbxbybwc0bqhnhjjecvgsh6hhhubvc3c2c2c5hphqjghtd6gmgxhbc7cdcbc9cbhwi2k1i5hndmgyhcc7cccacbc9hz' +
  'igk2iii0i2dohec9chcfcfchi3iikjixidieige19wi7i7ifixixc5c2byc9c1bxhnjaczgxh8hlhwc4cbc7cbcecchqjbhxdagph0hdcccfcecickcphxjki9hpdmh3hccmcrcpcoct' +
  'cwi4k3ini0i5e2hmcpcococsctcwi4k4j0ifigiqe7mqn2nko1oijpjmjhjljijhjfo2mnmmmrmtn3j9jmjfjjjmjmjlognqmkm7mbmlj9jmjhjjjljrjsoynvnbmlmfmmjdjojmjljn' +
  'jujzpgo0nhnhmlmrjijujpjsjvjxk4pyo8nqnqnumqg7gfgjgr9j9o9s9y9r9p9telayhwi0iaioczd1cycxd4d2d1h3iydqh7hihxd4d9d5d4d8dhdfhej3hze1hghvdbdfdcdddedj' +
  'dshijdi9i7echwdodpdkdkdodqe1hpjvioimioesfhfpftbzbxbxc0brblbkc59ehmgngzhd979f9i9o9u9s9vekipaqhghpi7clcxcucxctd0czgbhgiidph9hocpd3cyd0d0d5degj' +
  'hwioi6e3hpcxdad7dbd8dfdngpi7j8ifigeeevf5blbmbmbobdbab7bx96f2hqgmh2bdbpbjbjbqbjbfczfs9chdgbgo8t9094989e9r9teliri8aihmi5cfcococpcpctczfmhih1in' +
  'drhjcmczcxcxcyd3d8g0hthgj9iae8ewb9bbb6bcb3awaubr8xerf5hrgraxbab4b9bab4b2cpfh93evhdgeb2bfbcbdbfbjbedmfufh9dhdge8g8o8q8w929a9reliuiaidabi4c9cl' +
  'cjcjckcncvfnhjh4h4j8dvazavatb2aqalajbl8redesf2hsaoayasawb2auascmf18wegeuheapb0axb0azb7b1ddfff598ewhdavb4b2b2b2b9bgdlfufkfl9fhk858d8f8m8r8y9d' +
  'eliuifieila3kwktkqkck2jmj98kifiwj9jqfzhrhphhhmhih2gujkc3gfgrh6g3hshqhkhlhthgh8k1hccfgsh8g5huhohmhlhqhvhkkihthtcqh8gbhxhthrhnhshrhyl0i8iaibd2' +
  'kqkqkajvjkj68mi9ipj6jjazghhshlhohfh8gujfcbgegrh4b3gkhrhnhlhshkh8jwhecjgth6b7gihshohphnhvhjkchrhucuh7bbgohthrhqhthuhykuibiaidd9kpkajsjfj48ni5' +
  'imj2jfb2b3ghhnhshgh5gwj9cegdgrh6b6b9gkhohohshihbjqhdcogsh6bcbdgkhrhphrhuhlk8huhvcyh8bgbggnhshrhshshykpi8i6iadbk5joj9iy8pi0igivjdb6b3b1gehohd' +
  'h3grj3cdgcgqh3b5b7b5ghhmhohgh5jlhbcngth5bbb9b9gjhohohqhgk3hqhtcwh8bfbfbcglhqhshrhukji3i5i9d7jwjgiz95i9i8iqj6bkbkbjbggnhmhdh0jecughgrh8bjblbh' +
  'bfgoi2hphdjfhecxgsh6bqbobmbogphxi2hrjyhrhsd6h9brbtbrbogri0i3i1kdi9iaibdijkj49ghwieifixbmbrbobnbrgnhhh5j1ctgkguh9bvbybxbwbygwhvhjjmhld8gwh6bu' +
  'bzbybwbygvibhzjmhthwdeh9bzc4c1bxc1gyi6i8k3iai4i9dmj19ohrhxifikbzbtbxbxc2bzgmh9ivcxglgvh8c5c2c3c3c4c9guhlj2hkdaguh6cccbcbcdccchh0hzjmhwhwdrh7' +
  'cdc9cfcccecjgzidjpiai7i7du9yhjhphvifc5c5c2c1cac6c4gkimd2gmgvh8cbcbc9c7cecmcogtithlddgsh3cfckcfceckcpczgyj1hthrdqh7crctcqcrcucxd6h6jji9i6i8e6' +
  'mon5nko2j6jijfj9jcjhjdjenymlmimomrjajkjhjcjfjojnjmognnmmmomtjbjkjhjejhjojwjvp0nsnummmwjijmjljjjljrjvk1pinxo0o1mnfffoft9m9p9v9va2a3a8aielb3h2' +
  'h9hfcrd1d0czd0d9d9dig8i2dth4hfcxdad6d6d5dcdndugji7hue4hbd7dfdfdbdbdjdre9gmihi5i3egesf3bjbubvbrbxbqbpbtcz9bgug0gf969d9f9l9sa5a6afelhtash1hdcm' +
  'cwcscucwczd8dhfngpi3duh4cud0d1cxd1d6dedwfwh2ibhue6eub7bibhbgbkbdbebhcq94eggvg2babmblbjbnbqbpbsdnf19egyg38u9194989f9ra7afelhwhvalh8chcpcscmcp' +
  'cud0dfflgugsi6dtaub5b7b2b9b4b1b4cm8xe4eegwazb8bab7b8bhbdbeddep94ejgvb2bebdbdbdbibobrdnf2f79gh08j8n8q8t959c9safelhwhwhyadkzkvksktkgk1joj991iv' +
  'jejsfii6i2hzhvi1hphhhak0ckh9hmfki7i3hyhzi2i1huhokjiecxhnfmi8i4hzhwi1i2i7hxkzipird8ksknkmk7jvjfj48picisj9apfjhvhphmhohjh7h0jfcggxh8aufkhxhthl' +
  'hphuhjhajvhwcohcazfohwhuhohphuhxhokdididd2koklk3jpjgiz8ti5inj2aub5fihshshthihbgxjachgvh9ayb7fohuhohqhthnhcjqhwcrh8b3bbfohthqhqhshzhok9iaidd3' +
  'khk1jnj7iy8wi0ihiwayb7b6fhhohxhih8gzj4clgshab0babafnhqhrhwhnhbjkhvcthcb6bebgfmhshuhuhyhsk1iaicd7jwjfj2ir8xhsi9imaxb8b7b1fhhshgh4guixcigsh4b1' +
  'bcb7b6fkhqhshjh7jdhtcvh6b4bgbebcflhrhshvhkjti7i9d3jij3in97hxhvidb8bnbkbjbifrhmhdgzj0cvgqh5b9bobjbkbjfshyhmhcizhrd2h4bdbsbnbnbmfshxhzhpjii7i6' +
  'daj0ik9jhfhzhybhbobpbqbrbxfrheh0ihcwguh3brbyc0bxbyc4g0hqhhj3hvddh0bqbzc1bzbzc3fyi4hsj4i3i2dhib9sh4hbhubobybxbxbzc6c6foh0i5czglh0buc4c4c6c5ca' +
  'clfxhcichmdbgyc3cecdchcdckcrg3hpiyhzi0dua2gngsh2bxc7c5c3c3cgchcnfnhqd3gfgpc3cbcbcbcbcmcsd2fwhthedigkcaciclcicfcqcwdfg1i3hphldsmjn0nijfjhjgj9' +
  'j5jgjhjgjfnvmln1n7jijkjfjcj9jhjmjpjooco9mon8jijjjgjfjcjhjmjwjxovodogmpesf4959p9u9xa4ahalaubeelb3gjglcsd5d4d1d4d6dkdre7fihedygod3dad8dbdbdddp' +
  'e5elfwhkhge9esbkbwbwbybuc7c3c6chdp9dg7fg8s9a9g9m9ra7amawbcelh4avggcncxcxd2czd2dadre7flg5hee0b8bkblblbkbubsbsc8dd99dug8bbbobpbobnbwc2c3ckdoef' +
  '9gg98f8z94999f9ra6aubcelh4h6aol2kzkxkpkukfk4jnjq96jfjveri9i4i0huhwi2hthgh7kkcshoevi9i5i0hyhvhwi4hvhll2isd7kskpknkmkbjujhj78uisj9aqeuhuhrhnhk' +
  'hthgh9gwjxclhaaveuhvhshqhnhphuhohakhidd0kpkjkjk5jsjeix8wimj5aub4eshshqhkhphkh5gtjscqh6azb8euhuhshphqhyhlh8kcidd0kjkgk2jmjaiv90igiyaub6b3eshr' +
  'hnhuhhh9gvjlcqh9b4bab9ewhshohqhshnh7k5iad0k9jwjiiyip91i7iqb2bcbbb8erhphshfh7gxjdcvh6b2bhbbbaevhqhqhthjh7jui7d2jkj4irid8xhwicaub9b6b6b6eqhnha' +
  'h2gmj1cnh0axbdbcbab9euhkhohdgzjhi2cwj0ili59ahxhvbcbkbmbmblbnf0hdh3gqj1d0gvbbbmblbmbmbpf1hohggzj2hxd3iehu9kh7hqbebtbpbrbrbvc5ezh0giiad0gtbrc3' +
  'bzc3bzc2cefbhah0ivhudjhe9sgpgtbpc0bybzc1c3cfcmeyg6hnd2gcbwc6c6c4c7cccjcyfagghxhcdga4g1g5byc7cac9cacecpcydeeygzd7fuc4cgcgcgcfcjcwdcduf8h4gtdk' +
  'mynhjbjcjaj7j4j6jejfjdjdocmhn4jcjdjbj7j4j6jdjmjmjmouobmies8n999c9j9ta3aiasbdc3ekaseycjcvcwcucyd2d4dre4euflfrdub9bkbibmbnbpc2c4cid4do99ep8c8v' +
  '8y949d9na4atbcc1elfhajl6kzkwkrkskukhk0k4k89ejveqi7i4hwhwhwhthyhshghml2d1kwkrkpklknk8jwjgjn8zj8areshvhshnhmhnhqhhh6h9khcukokmklkik6jrjcjg91j3' +
  'avb4eshshrhohlhshhh5h7kacykjkfkgk3jpj8jb95iyawb6b5eshrhphmhrhjh4h6k4cxkakbjxjej0j398ipaybbb9b6eshqhmhqhhh5h5jvd1jyjmj6init94iab1bebcbab8eshh' +
  'hnhdgyh3jicyj3imi6ib91hyb0b9b8b8b7baephgh1gmgoj1ctichwhx99hpbcboblbobpbqbyf0gzglgmivd3hdhe9igtblbubtbsbrbxc6ckeyg6g9hud4gl9vfybsc2c1c1c0c9ch' +
  'cwddeyffgwd99nefbobybybzc4c3cacwdbe4ezf7d4nej5j8j5j2izj2j3jcjcjajhotmd868r8v8z979oa1aob8c1dqelabl6l2kykvkwkskwkfkjkkkr9jkzkskpklknkkkajvk1k4' +
  '95ktkokjkjkjk4jpjvjz94klkikfkdk3jnjrjv9akak9k8jujgjhjl9bk0jyjkj2j8j998jkj0ioipit93ifhxhxi592hfhghh9aglgn9mer9f9b';
const E = new Float32Array(169 * 169), B36 = '0123456789abcdefghijklmnopqrstuvwxyz';
{ let k = 0; for (let i = 0; i < 169; i++) { E[i * 170] = .5; for (let j = i + 1; j < 169; j++) { const v = (B36.indexOf(EQS[k]) * 36 + B36.indexOf(EQS[k + 1])) / 1000; E[i * 169 + j] = v; E[j * 169 + i] = 1 - v; k += 2; } } }
/* quantos combos de j sobram quando se segura uma mão i */
const REP = CL.map((n, i) => { for (let k = 0; k < NK; k++) if (CK[k] === i) return [C1[k], C2[k]]; });
const W = new Uint8Array(169 * 169);
for (let i = 0; i < 169; i++) { const [a, b] = REP[i]; for (let k = 0; k < NK; k++) if (C1[k] !== a && C1[k] !== b && C2[k] !== a && C2[k] !== b) W[i * 169 + CK[k]]++; }
const preEq = (i, w) => { let t = 0, s = 0; for (let j = 0; j < 169; j++) if (w[j]) { const x = W[i * 169 + j] * w[j]; t += x; s += x * E[i * 169 + j]; } return t ? s / t : 0; };
/* ordem das mãos por equity contra uma mão aleatória */
const ONE = new Float32Array(169).fill(1), RND = CL.map((_, i) => preEq(i, ONE)), ORDER = CL.map((_, i) => i).sort((a, b) => RND[b] - RND[a]);
const topRange = p => { const w = new Float32Array(169); let c = 0; for (const i of ORDER) { if (c / NK >= p - 1e-9) break; w[i] = 1; c += NC[i]; } return w; };

const NASH = {
  n: { p: [
    20.1, 20.1, 20.1, 20.1, 20.1, 20.1, 20.1, 20.1, 20.1, 20.1, 20.1, 20.1, 20.1,
    20.1, 20.1, 20.1, 20.1, 20.1, 20.1, 20.1, 20.1, 20.1, 20.1, 20.1, 19.9, 19.3,
    20.1, 20.1, 20.1, 20.1, 20.1, 20.1, 20.1, 20.1, 20.1, 20.1, 14.8, 13.5, 12.7,
    20.1, 20.1, 20.1, 20.1, 20.1, 20.1, 20.1, 20.1, 18.7, 14.8, 13.5, 10.6, 8.6,
    20.1, 20.1, 20.1, 20.1, 20.1, 20.1, 20.1, 20.1, 20.1, 11.3, 10.5, 7.2, 6.1,
    20.1, 20.1, 20.1, 20.1, 20.1, 20.1, 20.1, 20.1, 20.1, 14.4, 5.7, 4.5, 3.4,
    20.1, 17.9, 13, 12, 17.5, 20.1, 20.1, 20.1, 20.1, 18.8, 7.9, 2.7, 2.5,
    20.1, 16, 10, 8.5, 9, 10.8, 14.7, 20.1, 20.1, 20.1, 14.1, 2.5, 2.1,
    20.1, 15.1, 9.6, 6.5, 5.7, 4.9, 7, 10.8, 20.1, 20.1, 16.3, 2.3, 2,
    20.1, 14.2, 9, 6.1, 4.1, 3.4, 2.9, 2.6, 2.4, 20.1, 20.1, 2.4, 2,
    20.1, 13.1, 7.9, 5.3, 3.8, 2.7, 2.3, 2.1, 2, 2.1, 20.1, 2.2, 1.8,
    20.1, 12.2, 7.5, 5, 3.4, 2.5, 1.9, 1.8, 1.7, 1.8, 1.6, 20.1, 1.7,
    20.1, 11.6, 7, 4.6, 3, 2.2, 1.8, 1.6, 1.5, 1.5, 1.4, 1.4, 20.1
  ], c: [
    20.1, 20.1, 20.1, 20.1, 20.1, 20.1, 20.1, 20.1, 20.1, 20.1, 20.1, 20.1, 20.1,
    20.1, 20.1, 20.1, 20.1, 20.1, 20.1, 17.7, 15.4, 14.3, 13.2, 12.1, 11.4, 10.8,
    20.1, 20.1, 20.1, 20.1, 20.1, 16.2, 13, 10.5, 9.9, 8.9, 8.5, 7.8, 7.2,
    20.1, 20.1, 19.4, 20.1, 18.1, 13.4, 10.7, 8.8, 7, 6.9, 6.1, 5.8, 5.6,
    20.1, 20.1, 15.2, 12.7, 20.1, 11.5, 9.3, 7.4, 6.3, 5.2, 5.1, 4.8, 4.5,
    20.1, 17.1, 11.7, 9.5, 8.4, 20.1, 8.2, 7, 5.8, 5, 4.3, 4.1, 3.9,
    20.1, 13.8, 9.7, 7.6, 6.6, 6, 20.1, 6.5, 5.6, 4.8, 4.1, 3.6, 3.5,
    20.1, 12.3, 8, 6.4, 5.5, 5, 4.7, 20.1, 5.4, 4.8, 4.1, 3.6, 3.3,
    20.1, 11, 7.3, 5.4, 4.6, 4.2, 4.1, 4, 20.1, 4.9, 4.3, 3.8, 3.4,
    20.1, 10.2, 6.8, 5.1, 4, 3.7, 3.6, 3.6, 3.7, 20.1, 4.6, 4, 3.6,
    18.3, 9.1, 6.2, 4.7, 3.8, 3.3, 3.2, 3.2, 3.3, 3.5, 20.1, 3.8, 3.4,
    16.6, 8.7, 5.9, 4.5, 3.6, 3.2, 2.9, 2.9, 3, 3.1, 3, 20.1, 3.3,
    15.8, 8.1, 5.6, 4.2, 3.5, 3, 2.8, 2.6, 2.7, 2.8, 2.7, 2.6, 15
  ] },
  a: { p: [
    20.1, 20.1, 20.1, 20.1, 20.1, 20.1, 20.1, 20.1, 20.1, 20.1, 20.1, 20.1, 20.1,
    20.1, 20.1, 20.1, 20.1, 20.1, 20.1, 20.1, 20.1, 20.1, 20.1, 20.1, 20.1, 20.1,
    20.1, 20.1, 20.1, 20.1, 20.1, 20.1, 20.1, 20.1, 20.1, 20.1, 20.1, 20.1, 20.1,
    20.1, 20.1, 20.1, 20.1, 20.1, 20.1, 20.1, 20.1, 20.1, 20.1, 20.1, 18.1, 15,
    20.1, 20.1, 20.1, 20.1, 20.1, 20.1, 20.1, 20.1, 20.1, 20.1, 18.1, 14.1, 11.7,
    20.1, 20.1, 20.1, 20.1, 20.1, 20.1, 20.1, 20.1, 20.1, 20.1, 12.3, 11.5, 8.4,
    20.1, 20.1, 20.1, 20.1, 20.1, 20.1, 20.1, 20.1, 20.1, 20.1, 17.8, 6, 5.2,
    20.1, 20.1, 17.3, 14.6, 17, 18.5, 20.1, 20.1, 20.1, 20.1, 20.1, 9.2, 3.7,
    20.1, 20.1, 16.6, 11.2, 9.9, 10.6, 14.7, 19.8, 20.1, 20.1, 20.1, 14.9, 3.5,
    20.1, 20.1, 15.4, 10.7, 7.7, 6.6, 6.2, 7.1, 12.8, 20.1, 20.1, 20.1, 3.6,
    20.1, 20.1, 13.9, 9.7, 6.9, 4.9, 4.3, 3.9, 3.6, 3.8, 20.1, 17.8, 3.2,
    20.1, 20.1, 12.6, 8.8, 6.2, 4.4, 3.4, 3.2, 3, 3.1, 2.8, 20.1, 3,
    20.1, 19.4, 11.8, 8.1, 5.8, 4, 3.2, 2.7, 2.6, 2.6, 2.4, 2.3, 20.1
  ], c: [
    20.1, 20.1, 20.1, 20.1, 20.1, 20.1, 20.1, 20.1, 20.1, 20.1, 20.1, 20.1, 20.1,
    20.1, 20.1, 20.1, 20.1, 20.1, 20.1, 20.1, 20.1, 20.1, 20.1, 19.9, 18.6, 17.4,
    20.1, 20.1, 20.1, 20.1, 20.1, 20.1, 20.1, 17.1, 15.9, 14.7, 13.7, 12.6, 11.6,
    20.1, 20.1, 20.1, 20.1, 20.1, 20.1, 17.4, 14.4, 11.4, 10.9, 9.9, 9.3, 8.8,
    20.1, 20.1, 20.1, 20.1, 20.1, 19.4, 15, 12.2, 10.2, 8.4, 8, 7.5, 6.9,
    20.1, 20.1, 19.1, 15.6, 13.8, 20.1, 13.5, 11.2, 9.1, 7.8, 6.5, 6.2, 6,
    20.1, 20.1, 16.2, 12.5, 10.7, 9.7, 20.1, 10.3, 8.5, 7.2, 6.2, 5.4, 5.2,
    20.1, 20.1, 13.2, 10.4, 8.8, 7.9, 7.5, 20.1, 8.3, 7.1, 6.1, 5.3, 4.6,
    20.1, 18.3, 12, 8.7, 7.3, 6.6, 6.3, 6.1, 20.1, 7.1, 6.2, 5.4, 4.7,
    20.1, 16.7, 11.1, 8.1, 6.4, 5.7, 5.4, 5.3, 5.2, 20.1, 6.5, 5.7, 4.9,
    20.1, 15.2, 10.1, 7.6, 6.1, 4.9, 4.7, 4.6, 4.6, 4.9, 20.1, 5.4, 4.7,
    20.1, 14.3, 9.6, 7, 5.7, 4.8, 4.1, 4, 4.1, 4.3, 4.1, 20.1, 4.5,
    20.1, 13, 8.9, 6.7, 5.3, 4.5, 4, 3.7, 3.7, 3.9, 3.7, 3.6, 20.1
  ] }
};

/* ---------- ranges 6-max e mesa cheia, cash a 100 BB ----------
   Cada carta tem até cinco listas: R = aumenta sempre, C = paga sempre,
   RC = aumenta ou paga, RF = aumenta ou folda, CF = paga ou folda.
   São simplificações calibradas por frequências publicadas, não saída de solver. */
const RFI = {
  6: {
    LJ:  { R: '55+,A2s+,K9s+,Q9s+,J9s+,T9s,98s,ATo+,KJo+', RF: '44-22,K8s,87s,76s,65s,KTo,QJo' },
    HJ:  { R: '33+,A2s+,K7s+,Q8s+,J9s+,T8s+,98s,87s,76s,ATo+,KTo+,QJo', RF: '22,K6s-K5s,J8s,97s,65s,54s,A9o,QTo,JTo' },
    CO:  { R: '22+,A2s+,K4s+,Q7s+,J8s+,T8s+,97s+,87s,76s,65s,A9o+,KTo+,QTo+,JTo', RF: 'K3s-K2s,Q6s,J7s,T7s,86s,75s,54s,A8o,A5o,K9o' },
    BTN: { R: '22+,A2s+,K2s+,Q2s+,J5s+,T6s+,96s+,85s+,75s+,64s+,54s,A2o+,K9o+,Q9o+,J9o+,T9o', RF: 'J4s-J3s,T5s,95s,84s,74s,63s,53s,43s,K8o-K7o,Q8o,J8o,T8o,98o' },
    SB:  { R: '22+,A2s+,K2s+,Q4s+,J6s+,T6s+,96s+,86s+,75s+,64s+,54s,A3o+,K9o+,Q9o+,J9o+,T9o', RF: 'Q3s-Q2s,J5s,85s,74s,53s,A2o,K8o-K7o,Q8o,98o' }
  }
};
RFI[9] = {
  UTG:     { R: '66+,ATs+,A5s-A4s,KTs+,QTs+,JTs,AJo+,KQo', RF: '55-22,A9s-A6s,A3s-A2s,K9s,T9s,98s' },
  'UTG+1': { R: '55+,A8s+,A5s-A3s,K9s+,QTs+,JTs,T9s,AJo+,KQo', RF: '44-22,A7s-A6s,A2s,Q9s,J9s,98s,87s,ATo,KJo' },
  'UTG+2': { R: '44+,A2s+,K9s+,QTs+,JTs,J9s,T9s,98s,AJo+,KQo', RF: '33-22,K8s,Q9s,87s,76s,ATo,KJo' },
  ...RFI[6]
};
/* herói x quem abriu (2,5 BB; o SB abre 3 BB) */
const VS_OPEN = {
  HJ:  { LJ: { R: 'QQ+,AQs+,AKo', RC: 'JJ,TT,AJs,KQs', RF: 'ATs,A5s-A4s,KJs-KTs,QJs,AQo', CF: '99-77,JTs' } },
  CO:  { LJ: { R: 'QQ+,AQs+,A5s,AKo', RC: 'JJ,TT,AJs,KQs', RF: 'ATs,A4s,KJs-KTs,QJs,65s,AQo', CF: '99-77,JTs,T9s' },
         HJ: { R: 'JJ+,AJs+,A5s,KQs,AQo+', RC: 'TT,ATs,KJs', RF: 'A4s-A3s,KTs,QJs-QTs,76s,65s,AJo,KQo', CF: '99-66,JTs,T9s' } },
  BTN: { LJ: { R: 'QQ+,AQs+,A5s,AKo', RC: 'JJ,TT,AJs-ATs,KQs-KJs,AQo', C: '99-77,QJs,JTs', RF: 'A4s-A3s,KTs-K9s,76s,65s', CF: '66-55,A9s,QTs,T9s,98s,KQo' },
         HJ: { R: 'QQ+,AJs+,A5s-A4s,KQs,AKo', RC: 'JJ,TT,ATs,KJs-KTs,QJs,AQo', C: '99-77,JTs', RF: 'A3s,K9s,QTs,76s,65s,AJo,KQo', CF: '66-55,A9s,T9s,98s' },
         CO: { R: 'JJ+,ATs+,A5s-A3s,KTs+,QJs,AQo+', RC: 'TT,99,QTs,JTs,AJo,KQo', C: '88-66,A9s,T9s', RF: 'A2s,K9s,Q9s,J9s,87s,76s,65s,54s,ATo,KJo', CF: '55-22,A8s,98s' } },
  SB:  { LJ: { R: 'JJ+,AQs+,KQs,AKo', RF: 'TT,99,AJs-ATs,A5s-A4s,KJs-KTs,QJs,AQo' },
         HJ: { R: 'JJ+,AJs+,KQs,AQo+', RF: 'TT-88,ATs,A5s-A3s,KJs-KTs,QJs,JTs,AJo,KQo' },
         CO: { R: 'TT+,ATs+,A5s,KJs+,AQo+', RF: '99-77,A9s-A8s,A4s-A3s,KTs-K9s,QJs-QTs,JTs,T9s,AJo,KQo' },
         BTN:{ R: 'TT+,ATs+,A5s-A4s,KTs+,QJs,AQo+', RF: '99-66,A9s-A7s,A3s-A2s,K9s,QTs-Q9s,JTs-J9s,T9s,98s,87s,76s,65s,AJo-ATo,KQo-KJo' } },
  BB:  { LJ: { R: 'QQ+,AKs,A5s,AKo', RC: 'JJ,AQs-ATs,A4s,KQs-KJs,65s,54s', C: 'TT-22,A9s-A6s,A3s-A2s,KTs-K5s,QJs-Q8s,JTs-J8s,T9s-T8s,98s-97s,87s-86s,76s-75s,64s,AQo-ATo,KQo-KJo', CF: 'K4s-K2s,Q7s-Q6s,J7s,T7s,96s,85s,53s,KTo,QJo' },
         HJ: { R: 'QQ+,AQs+,A5s-A4s,AKo', RC: 'JJ,TT,AJs-ATs,A3s,KQs-KJs,QJs,87s,76s,65s,54s,AQo', C: '99-22,A9s-A6s,A2s,KTs-K4s,QTs-Q7s,JTs-J8s,T9s-T8s,98s-97s,86s,75s,64s,53s,AJo-A9o,KQo-KTo,QJo-QTo,JTo', CF: 'K3s-K2s,Q6s-Q4s,J7s,T7s,96s,85s,74s,43s,A8o' },
         CO: { R: 'JJ+,AJs+,A5s-A4s,KQs,AQo+', RC: 'TT,ATs,A3s,KJs-KTs,QJs,JTs,87s,76s,65s,54s,AJo,KQo', C: '99-22,A9s-A6s,A2s,K9s-K2s,QTs-Q5s,J9s-J7s,T9s-T7s,98s-96s,86s-85s,75s-74s,64s,53s,ATo-A7o,A5o,KJo-K9o,QJo-QTo,JTo', CF: 'Q4s-Q2s,J6s-J5s,T6s,95s,63s,43s,A6o,A4o-A3o,Q9o,J9o,T9o' },
         BTN:{ R: 'TT+,ATs+,A5s-A4s,KJs+,AQo+', RC: '99,A9s,A3s-A2s,KTs-K9s,QJs-QTs,JTs-J9s,T9s-T8s,97s,87s-86s,76s,65s,54s,AJo,KQo-KJo', C: '88-22,A8s-A6s,K8s-K2s,Q9s-Q2s,J8s-J5s,T7s-T6s,98s,96s,85s,75s-74s,64s-63s,53s,43s,ATo-A2o,KTo-K7o,QJo-Q8o,JTo-J9o,T9o-T8o,98o', CF: 'J4s-J2s,T5s-T4s,95s,84s,52s,K6o-K5o,J8o,87o,76o' },
         SB: { R: 'TT+,ATs+,A5s-A4s,KTs+,AQo+', RC: '99,88,A9s-A8s,A3s-A2s,K9s,QJs-QTs,JTs,T9s,98s,87s,76s,65s,54s,AJo-ATo,KQo', RF: 'K6o-K5o,Q8o', C: '77-22,A7s-A6s,K8s-K2s,Q9s-Q3s,J9s-J6s,T8s-T6s,97s-96s,86s-85s,75s-74s,64s-63s,53s,43s,A9o-A2o,KJo-K8o,QJo-Q9o,JTo-J9o,T9o,98o', CF: 'Q2s,J5s-J4s,T5s,95s,84s,52s,K7o,J8o,T8o,87o,76o' } }
};
/* quem abriu e levou 3-bet; aumentar aqui é 4-bet */
const VS_3BET = {
  'LJ x BTN':   { t: 'LJ abriu, BTN deu 3-bet', ip: 0, R: 'KK+,A5s', RC: 'QQ,AKs,AKo', RF: 'A4s,AQo', C: 'JJ,TT,AQs-AJs,KQs', CF: '99-77,ATs,KJs-KTs,QJs,JTs,T9s' },
  'CO x BTN':   { t: 'CO abriu, BTN deu 3-bet', ip: 0, R: 'QQ+,AKs,A5s,AKo', RC: 'JJ,AQs', RF: 'A4s-A3s,AQo', C: 'TT-88,AJs-ATs,KQs-KJs,QJs,JTs', CF: '77-55,KTs,QTs,T9s,98s,87s,76s' },
  'HJ x blinds':{ t: 'HJ abriu, SB ou BB deu 3-bet', ip: 1, R: 'KK+,AKs,A5s,AKo', RC: 'QQ,AQs', RF: 'A4s-A3s', C: 'JJ-77,AJs-ATs,KQs-KTs,QJs-QTs,JTs,T9s,AQo', CF: '66-44,A9s-A8s,K9s,Q9s,J9s,98s,87s,76s,AJo,KQo' },
  'BTN x blinds':{ t: 'BTN abriu, SB ou BB deu 3-bet', ip: 1, R: 'QQ+,AKs,A5s-A4s,AKo', RC: 'JJ,TT,AQs,AQo', RF: 'A3s-A2s,ATo', C: '99-66,AJs-A8s,KQs-K9s,QJs-Q9s,JTs-J9s,T9s-T8s,98s,87s,76s,65s,AJo,KQo', CF: '55-22,A7s-A6s,K8s-K7s,Q8s,J8s,97s,86s,75s,54s,KJo,QJo' },
  'SB x BB':    { t: 'SB abriu, BB deu 3-bet', ip: 0, R: 'QQ+,AKs,A5s,AKo', RC: 'JJ,TT,AQs,AQo', RF: 'A4s-A3s,K8s,ATo', C: '99-77,AJs-A9s,KQs-KTs,QJs-QTs,JTs,T9s,AJo,KQo', CF: '66-44,A8s-A6s,K9s,Q9s,J9s,T8s,98s,87s,76s,65s,KJo' }
};
const OPENS = { LJ: 2.5, HJ: 2.5, CO: 2.5, BTN: 2.5, SB: 3 };

/* carta -> por classe: código de ação (0 folda, 1 aumenta, 2 paga, 3 aumenta/paga, 4 aumenta/folda, 5 paga/folda) */
const ACT = { R: 1, C: 2, RC: 3, RF: 4, CF: 5 };
const chart = c => { const o = new Uint8Array(169); for (const k in ACT) if (c[k]) { const w = PK.parseRange(c[k]); for (let i = 0; i < 169; i++) if (w[i]) { if (o[i]) (chart.dup = chart.dup || []).push(CL[i]); o[i] = ACT[k]; } } return o; };
/* peso de aumentar e de pagar em cada código; as mistas contam metade */
const PR = [0, 1, 0, .5, .5, 0], PC = [0, 0, 1, .5, 0, .5];
const chartFreq = o => { let r = 0, c = 0; for (let i = 0; i < 169; i++) { r += PR[o[i]] * NC[i]; c += PC[o[i]] * NC[i]; } return { r: r / NK, c: c / NK }; };
const raiseW = o => Float32Array.from(o, x => PR[x]), callW = o => Float32Array.from(o, x => PC[x]);

root.PD = { E, W, REP, preEq, RND, ORDER, topRange, NASH, RFI, VS_OPEN, VS_3BET, OPENS, chart, chartFreq, raiseW, callW, PR, PC };
if (typeof module !== 'undefined') module.exports = root.PD;
})(typeof self !== 'undefined' ? self : globalThis);
