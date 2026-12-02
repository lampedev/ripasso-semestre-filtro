// Dati di prova per lo sviluppo — usati SOLO se window.BANK è assente o vuoto.
// 34 domande realistiche su 3 UD, dei 3 tipi, con varianti e refusi per il test e2e.
window.FIXTURE_BANK = {
  generato: '2026-12-01T09:00:00.000Z',
  domande: [
    {
      id: 'u3-replicazione-del-dna-001', ud: 3, argomento: 'Replicazione del DNA',
      tipo: 'vf', sottoargomento: 'Replicazione semiconservativa', difficolta: 1,
      domanda: 'La replicazione del DNA è semiconservativa: ogni nuova doppia elica conserva un filamento parentale e ne contiene uno di nuova sintesi.',
      risposta: true,
      spiegazione: 'Ogni forcella produce due eliche ibride, ciascuna formata da un filamento vecchio e uno nuovo: è la dimostrazione dell\'esperimento di Meselson e Stahl.',
      fonte: 'p. 58'
    },
    {
      id: 'u3-replicazione-del-dna-002', ud: 3, argomento: 'Replicazione del DNA',
      tipo: 'vf', sottoargomento: 'Elicasi', difficolta: 1,
      domanda: 'La DNA elicasi sintetizza un breve innesco di RNA necessario all\'avvio della sintesi del nuovo filamento.',
      risposta: false,
      spiegazione: 'L\'innesco di RNA è prodotto dalla DNA primasi; l\'elicasi usa ATP per separare i due filamenti aprendo la forcella replicativa.',
      fonte: 'p. 59'
    },
    {
      id: 'u3-replicazione-del-dna-003', ud: 3, argomento: 'Replicazione del DNA',
      tipo: 'vf', sottoargomento: 'Proofreading', difficolta: 2,
      domanda: 'Il proofreading della DNA polimerasi rimuove i nucleotidi appaiati in modo errato grazie all\'attività esonucleasica 3′→5′.',
      risposta: true,
      spiegazione: 'L\'attività esonucleasica 3′→5′ della DNA polimerasi riporta indietro l\'enzima e idrolizza il nucleotide sbagliato prima che la sintesi prosegua.',
      fonte: 'p. 60'
    },
    {
      id: 'u3-replicazione-del-dna-004', ud: 3, argomento: 'Replicazione del DNA',
      tipo: 'multipla', sottoargomento: 'Topoisomerasi', difficolta: 2,
      domanda: 'Quale enzima allevia la tensione torsionale che si accumula davanti alla forcella replicativa?',
      opzioni: ['DNA topoisomerasi', 'DNA elicasi', 'DNA primasi', 'DNA ligasi', 'DNA polimerasi III'],
      corretta: 0,
      spiegazione: 'La topoisomerasi taglia e ricuce il DNA per scaricare i superavvolgimenti; l\'elicasi invece separa i filamenti e la ligasi salda le interruzioni.',
      fonte: 'p. 59'
    },
    {
      id: 'u3-replicazione-del-dna-005', ud: 3, argomento: 'Replicazione del DNA',
      tipo: 'multipla', sottoargomento: 'Frammenti di Okazaki', difficolta: 2,
      domanda: 'Che cosa sono i frammenti di Okazaki?',
      opzioni: [
        'Brevi tratti di DNA sintetizzati sul filamento discontinuo',
        'Brevi sequenze di RNA sintetizzate sul filamento continuo',
        'Tratti di DNA rimossi dal filamento parentale durante la correzione',
        'Segmenti di DNA che uniscono i telomeri ai cromosomi',
        'Frammenti di RNA eliminati dopo la maturazione del trascritto'
      ],
      corretta: 0,
      spiegazione: 'Sul filamento lento la DNA polimerasi procede a ritroso rispetto alla forcella e produce tratti discontinui, poi uniti dalla DNA ligasi.',
      fonte: 'p. 60'
    },
    {
      id: 'u3-replicazione-del-dna-006', ud: 3, argomento: 'Replicazione del DNA',
      tipo: 'multipla', sottoargomento: 'Proofreading', difficolta: 2,
      domanda: 'Quale attività della DNA polimerasi consente di correggere un appaiamento errato appena inserito?',
      opzioni: ['Attività esonucleasica 3′→5′', 'Attività esonucleasica 5′→3′', 'Attività elicasica ATP-dipendente', 'Attività ligasica NAD-dipendente', 'Attività primasica RNA-dipendente'],
      corretta: 0,
      spiegazione: 'La correzione di bozze sfrutta l\'esonucleasi 3′→5′, che degrada l\'estremità 3′ del filamento neo-sintetizzato rimuovendo il nucleotide errato.',
      fonte: 'p. 60'
    },
    {
      id: 'u3-replicazione-del-dna-007', ud: 3, argomento: 'Replicazione del DNA',
      tipo: 'multipla', sottoargomento: 'DNA polimerasi', difficolta: 1,
      domanda: 'In quale direzione viene allungato il nuovo filamento di DNA?',
      opzioni: ['In direzione 5′→3′', 'In direzione 3′→5′', 'Verso l\'origine di replicazione', 'Verso il telomero più vicino', 'Verso il centromero del cromosoma'],
      corretta: 0,
      spiegazione: 'La DNA polimerasi aggiunge nucleotidi al gruppo 3′-OH libero, quindi allunga sempre in direzione 5′→3′.',
      fonte: 'p. 59'
    },
    {
      id: 'u3-replicazione-del-dna-008', ud: 3, argomento: 'Replicazione del DNA',
      tipo: 'multipla', sottoargomento: 'DNA ligasi', difficolta: 1,
      domanda: 'Quale enzima unisce i frammenti di Okazaki dopo la rimozione dell\'innesco?',
      opzioni: ['DNA ligasi', 'DNA primasi', 'DNA elicasi', 'DNA topoisomerasi', 'DNA polimerasi I'],
      corretta: 0,
      spiegazione: 'La DNA ligasi forma il legame fosfodiestere tra il 3′-OH di un frammento e il 5′-fosfato del successivo; la polimerasi I rimuove l\'innesco ma non salda i frammenti.',
      fonte: 'p. 60'
    },
    {
      id: 'u3-replicazione-del-dna-009', ud: 3, argomento: 'Replicazione del DNA',
      tipo: 'completa', sottoargomento: 'DNA ligasi', difficolta: 1,
      domanda: 'La DNA ____ unisce i frammenti di Okazaki dopo la rimozione dell\'innesco di RNA.',
      risposta: 'ligasi', accettate: ['DNA ligasi'],
      spiegazione: 'La DNA ligasi catalizza la formazione del legame fosfodiestere che salda i frammenti del filamento discontinuo.',
      fonte: 'p. 60'
    },
    {
      id: 'u3-replicazione-del-dna-010', ud: 3, argomento: 'Replicazione del DNA',
      tipo: 'completa', sottoargomento: 'Primasi', difficolta: 1,
      domanda: 'L\'enzima che sintetizza un breve innesco di RNA sulla forcella replicativa è la DNA ____.',
      risposta: 'primasi', accettate: ['RNA primasi'],
      spiegazione: 'La DNA primasi è una RNA polimerasi DNA-dipendente: crea il primer di RNA su cui la DNA polimerasi può iniziare ad aggiungere desossinucleotidi.',
      fonte: 'p. 59'
    },

    {
      id: 'u3-trascrizione-001', ud: 3, argomento: 'Trascrizione',
      tipo: 'vf', sottoargomento: 'RNA polimerasi II', difficolta: 1,
      domanda: 'Nella trascrizione eucariotica l\'RNA polimerasi II sintetizza l\'mRNA, cioè il trascritto che verrà tradotto in proteina.',
      risposta: true,
      spiegazione: 'L\'RNA polimerasi II trascrive i geni codificanti proteine; l\'RNA polimerasi I produce gli rRNA maggiori e la III i tRNA e gli rRNA minori.',
      fonte: 'p. 72'
    },
    {
      id: 'u3-trascrizione-002', ud: 3, argomento: 'Trascrizione',
      tipo: 'vf', sottoargomento: 'TATA box', difficolta: 2,
      domanda: 'Il TATA box è una sequenza di terminazione situata all\'estremità 3′ del gene trascritto.',
      risposta: false,
      spiegazione: 'Il TATA box è un elemento del promotore, posto a monte del sito di inizio: aiuta a posizionare l\'RNA polimerasi II e i fattori generali di trascrizione.',
      fonte: 'p. 73'
    },
    {
      id: 'u3-trascrizione-003', ud: 3, argomento: 'Trascrizione',
      tipo: 'multipla', sottoargomento: 'RNA polimerasi II', difficolta: 1,
      domanda: 'Quale RNA polimerasi eucariotica trascrive i geni che codificano per proteine?',
      opzioni: ['RNA polimerasi II', 'RNA polimerasi I', 'RNA polimerasi III', 'RNA polimerasi IV', 'DNA polimerasi II'],
      corretta: 0,
      spiegazione: 'La RNA polimerasi II produce mRNA e alcuni snRNA; la polimerasi I e la III si occupano invece degli RNA non codificanti della traduzione.',
      fonte: 'p. 72'
    },
    {
      id: 'u3-trascrizione-004', ud: 3, argomento: 'Trascrizione',
      tipo: 'multipla', sottoargomento: 'TATA box', difficolta: 2,
      domanda: 'A che cosa serve il TATA box nella trascrizione?',
      opzioni: ['A posizionare l\'RNA polimerasi sul promotore', 'A segnalare il sito di poliadenilazione', 'A rimuovere gli introni dal trascritto', 'A tradurre la sequenza in proteina', 'A legare l\'aminoacil-tRNA sul ribosoma'],
      corretta: 0,
      spiegazione: 'Il TATA box è riconosciuto da fattori generali di trascrizione che guidano l\'assemblaggio della polimerasi sul promotore; la poliadenilazione dipende da altre sequenze.',
      fonte: 'p. 73'
    },
    {
      id: 'u3-trascrizione-005', ud: 3, argomento: 'Trascrizione',
      tipo: 'completa', sottoargomento: 'RNA polimerasi II', difficolta: 1,
      domanda: 'L\'enzima che sintetizza RNA usando il DNA come stampo è l\'RNA ____.',
      risposta: 'polimerasi', accettate: ['RNA polimerasi'],
      spiegazione: 'L\'RNA polimerasi legge il filamento stampo in direzione 3′→5′ e sintetizza il trascritto in direzione 5′→3′.',
      fonte: 'p. 72'
    },

    {
      id: 'u3-traduzione-001', ud: 3, argomento: 'Traduzione',
      tipo: 'vf', sottoargomento: 'Ribosomi', difficolta: 2,
      domanda: 'Il ribosoma scorre l\'mRNA in direzione 5′→3′ e costruisce la catena polipeptidica dal terminale N verso il C.',
      risposta: true,
      spiegazione: 'Il ribosoma legge i codoni in 5′→3′ e aggiunge ogni amminoacido al gruppo carbossilico della catena nascente, che quindi cresce dal terminale N al C.',
      fonte: 'p. 84'
    },
    {
      id: 'u3-traduzione-002', ud: 3, argomento: 'Traduzione',
      tipo: 'vf', sottoargomento: 'Anticodoni', difficolta: 2,
      domanda: 'L\'anticodone del tRNA è complementare al codone dell\'mRNA e contiene timina al posto dell\'uracile.',
      risposta: false,
      spiegazione: 'L\'anticodone è una sequenza di RNA e quindi contiene uracile, non timina: è complementare e antiparallelo al codone dell\'mRNA.',
      fonte: 'p. 85'
    },
    {
      id: 'u3-traduzione-003', ud: 3, argomento: 'Traduzione',
      tipo: 'multipla', sottoargomento: 'tRNA', difficolta: 1,
      domanda: 'Quale molecola porta l\'amminoacido al ribosoma durante la traduzione?',
      opzioni: ['tRNA', 'mRNA', 'rRNA', 'DNA', 'snRNA'],
      corretta: 0,
      spiegazione: 'Il tRNA si carica dell\'amminoacido specifico e lo presenta al ribosoma tramite l\'appaiamento tra anticodone e codone.',
      fonte: 'p. 85'
    },
    {
      id: 'u3-traduzione-004', ud: 3, argomento: 'Traduzione',
      tipo: 'multipla', sottoargomento: 'Codoni', difficolta: 1,
      domanda: 'Quale codone segnala l\'inizio della traduzione?',
      opzioni: ['AUG', 'UAA', 'UAG', 'UGA', 'AUU'],
      corretta: 0,
      spiegazione: 'AUG è il codone di inizio e codifica per la metionina; UAA, UAG e UGA sono i tre codoni di stop.',
      fonte: 'p. 86'
    },
    {
      id: 'u3-traduzione-005', ud: 3, argomento: 'Traduzione',
      tipo: 'completa', sottoargomento: 'Fattori di terminazione', difficolta: 2,
      domanda: 'I fattori di ____ riconoscono i codoni di stop e liberano il polipeptide dal ribosoma.',
      risposta: 'terminazione', accettate: ['rilascio'],
      spiegazione: 'Nessun tRNA possiede anticodoni per i codoni di stop: sono i fattori di terminazione (detti anche di rilascio) a staccare la catena dal ribosoma.',
      fonte: 'p. 87'
    },

    {
      id: 'u1-biomolecole-001', ud: 1, argomento: 'Biomolecole',
      tipo: 'vf', sottoargomento: 'Legame peptidico', difficolta: 1,
      domanda: 'Il legame peptidico si forma tra il gruppo carbossilico di un amminoacido e il gruppo amminico del successivo, con perdita di una molecola d\'acqua.',
      risposta: true,
      spiegazione: 'È una condensazione: il carbonio carbossilico di un amminoacido si lega all\'azoto amminico del successivo liberando acqua e formando il legame C–N.',
      fonte: 'p. 22'
    },
    {
      id: 'u1-biomolecole-002', ud: 1, argomento: 'Biomolecole',
      tipo: 'vf', sottoargomento: 'Carboidrati', difficolta: 1,
      domanda: 'I carboidrati sono molecole prevalentemente idrofobiche formate da lunghe catene di acidi grassi.',
      risposta: false,
      spiegazione: 'I carboidrati sono polari e idrofili, formati da zuccheri; le lunghe catene di acidi grassi sono invece tipiche dei lipidi.',
      fonte: 'p. 18'
    },
    {
      id: 'u1-biomolecole-003', ud: 1, argomento: 'Biomolecole',
      tipo: 'multipla', sottoargomento: 'Carboidrati', difficolta: 1,
      domanda: 'Quale legame tiene insieme due monosaccaridi in un disaccaride?',
      opzioni: ['Legame glicosidico', 'Legame peptidico', 'Legame estere', 'Legame fosfodiestere', 'Legame idrogeno'],
      corretta: 0,
      spiegazione: 'Il legame glicosidico si forma tra il carbonio anomerico di uno zucchero e un ossidrile dell\'altro, con eliminazione di acqua.',
      fonte: 'p. 18'
    },
    {
      id: 'u1-biomolecole-004', ud: 1, argomento: 'Biomolecole',
      tipo: 'multipla', sottoargomento: 'Amminoacidi', difficolta: 1,
      domanda: 'Quale coppia di gruppi funzionali caratterizza tutti gli amminoacidi proteici?',
      opzioni: ['Un gruppo amminico e un gruppo carbossilico', 'Un gruppo fosfato e un gruppo ossidrilico', 'Un gruppo aldeidico e un gruppo chetonico', 'Due gruppi carbossilici e un gruppo amminico', 'Un gruppo sulfidrilico e un gruppo fosfato'],
      corretta: 0,
      spiegazione: 'Ogni amminoacido ha un carbonio α legato a un gruppo amminico, a un gruppo carbossilico, a un idrogeno e a una catena laterale variabile.',
      fonte: 'p. 21'
    },
    {
      id: 'u1-biomolecole-005', ud: 1, argomento: 'Biomolecole',
      tipo: 'completa', sottoargomento: 'Legame peptidico', difficolta: 1,
      domanda: 'Il legame che unisce due amminoacidi in una catena polipeptidica si chiama legame ____.',
      risposta: 'peptidico', accettate: [],
      spiegazione: 'Il legame peptidico è un legame ammidico che si forma per condensazione tra il carbossile di un amminoacido e l\'ammina del successivo.',
      fonte: 'p. 22'
    },

    {
      id: 'u1-virus-001', ud: 1, argomento: 'Virus',
      tipo: 'vf', sottoargomento: 'Capside', difficolta: 1,
      domanda: 'Il capside è l\'involucro proteico che racchiude l\'acido nucleico virale.',
      risposta: true,
      spiegazione: 'Il capside è formato da subunità proteiche dette capsomeri e protegge il genoma virale; alcuni virus possiedono anche un involucro membranoso esterno.',
      fonte: 'p. 34'
    },
    {
      id: 'u1-virus-002', ud: 1, argomento: 'Virus',
      tipo: 'vf', sottoargomento: 'Ciclo lisogenico', difficolta: 2,
      domanda: 'Nel ciclo lisogenico il genoma virale viene immediatamente replicato e la cellula ospite viene lisata.',
      risposta: false,
      spiegazione: 'Nel ciclo lisogenico il genoma virale si integra nel DNA dell\'ospite e resta quiescente; la replicazione massiccia e la lisi sono proprie del ciclo litico.',
      fonte: 'p. 37'
    },
    {
      id: 'u1-virus-003', ud: 1, argomento: 'Virus',
      tipo: 'multipla', sottoargomento: 'Retrovirus', difficolta: 1,
      domanda: 'Quale enzima permette ai retrovirus di sintetizzare DNA a partire dal proprio genoma a RNA?',
      opzioni: ['Trascrittasi inversa', 'DNA ligasi', 'RNA polimerasi II', 'DNA elicasi', 'Proteasi virale'],
      corretta: 0,
      spiegazione: 'La trascrittasi inversa copia l\'RNA virale in DNA complementare, che poi viene integrato nel genoma della cellula ospite.',
      fonte: 'p. 38'
    },
    {
      id: 'u1-virus-004', ud: 1, argomento: 'Virus',
      tipo: 'completa', sottoargomento: 'Retrovirus', difficolta: 1,
      domanda: 'I virus a RNA che copiano il proprio genoma in DNA usando la trascrittasi inversa sono detti ____.',
      risposta: 'retrovirus', accettate: [],
      spiegazione: 'Il prefisso "retro" indica il flusso inverso dell\'informazione, dall\'RNA al DNA, rispetto al dogma centrale classico.',
      fonte: 'p. 38'
    },

    {
      id: 'u5-mitocondri-001', ud: 5, argomento: 'Mitocondri',
      tipo: 'vf', sottoargomento: 'Struttura', difficolta: 1,
      domanda: 'Le creste mitocondriali aumentano la superficie della membrana interna su cui si trova la catena respiratoria.',
      risposta: true,
      spiegazione: 'Le creste sono pieghe della membrana interna: ampliano la superficie disponibile per i complessi della catena respiratoria e per l\'ATP sintasi.',
      fonte: 'p. 128'
    },
    {
      id: 'u5-mitocondri-002', ud: 5, argomento: 'Mitocondri',
      tipo: 'vf', sottoargomento: 'Catena respiratoria', difficolta: 2,
      domanda: 'La fosforilazione ossidativa avviene nella membrana mitocondriale esterna.',
      risposta: false,
      spiegazione: 'La catena respiratoria e l\'ATP sintasi si trovano nella membrana mitocondriale interna; quella esterna è molto più permeabile e non ospita la fosforilazione ossidativa.',
      fonte: 'p. 130'
    },
    {
      id: 'u5-mitocondri-003', ud: 5, argomento: 'Mitocondri',
      tipo: 'multipla', sottoargomento: 'ATP sintasi', difficolta: 2,
      domanda: 'Quale complesso della membrana interna mitocondriale accoppia il gradiente protonico alla sintesi di ATP?',
      opzioni: ['ATP sintasi', 'TOM', 'TIM', 'SAM', 'OXA'],
      corretta: 0,
      spiegazione: 'L\'ATP sintasi (complesso F0F1) sfrutta il flusso di protoni verso la matrice per fosforilare l\'ADP; TOM e TIM sono traslocatori di proteine.',
      fonte: 'p. 131'
    },
    {
      id: 'u5-mitocondri-004', ud: 5, argomento: 'Mitocondri',
      tipo: 'multipla', sottoargomento: 'Ciclo di Krebs', difficolta: 1,
      domanda: 'In quale compartimento mitocondriale si svolge il ciclo di Krebs?',
      opzioni: ['Matrice mitocondriale', 'Spazio intermembrana', 'Membrana esterna', 'Cresta mitocondriale', 'Citoplasma'],
      corretta: 0,
      spiegazione: 'Il ciclo di Krebs è catalizzato da enzimi solubili della matrice; la catena respiratoria, invece, è inserita nella membrana interna.',
      fonte: 'p. 129'
    },
    {
      id: 'u5-mitocondri-005', ud: 5, argomento: 'Mitocondri',
      tipo: 'completa', sottoargomento: 'Struttura', difficolta: 2,
      domanda: 'Secondo la teoria endosimbiotica, i mitocondri derivano da batteri ____ inglobati da una cellula eucariotica ancestrale.',
      risposta: 'aerobi', accettate: ['aerobici'],
      spiegazione: 'L\'endosimbiosi tra un procariote aerobio e una cellula ospite spiegherebbe il doppio membrane e il genoma mitocondriale proprio.',
      fonte: 'p. 127'
    }
  ]
};
