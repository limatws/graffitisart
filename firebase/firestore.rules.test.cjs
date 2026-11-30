const fs = require('node:fs');
const path = require('node:path');
const {
  initializeTestEnvironment,
  assertSucceeds,
  assertFails
} = require('@firebase/rules-unit-testing');
const {
  doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc,
  collection, query, where, serverTimestamp
} = require('firebase/firestore');

const PROJECT_ID = 'cultura-de-rua-rules-test';
const RULES = fs.readFileSync(
  path.join(__dirname, 'firestore.rules'),
  'utf8'
);

let env;
let userA;
let userB;
let admin;

const profile = (username = 'lima', displayName = 'Lima') => ({
  username,
  displayName,
  createdAt: serverTimestamp(),
  updatedAt: serverTimestamp()
});

describe('CULTURA DE RUA — Firestore Security Rules', function () {
  this.timeout(15000);

  before(async () => {
    env = await initializeTestEnvironment({
      projectId: PROJECT_ID,
      firestore: { rules: RULES }
    });
    userA = env.authenticatedContext('user-a').firestore();
    userB = env.authenticatedContext('user-b').firestore();
    admin = env.authenticatedContext('admin-user', { admin: true }).firestore();

    await env.withSecurityRulesDisabled(async (context) => {
      const db = context.firestore();
      await setDoc(doc(db, 'users/user-a'), {
        username: 'lima', displayName: 'Lima',
        createdAt: new Date(), updatedAt: new Date()
      });
      await setDoc(doc(db, 'users/user-b'), {
        username: 'rua', displayName: 'Rua',
        createdAt: new Date(), updatedAt: new Date()
      });
      await setDoc(doc(db, 'posts/post-public'), {
        ownerUid: 'user-b', text: 'Arte na rua', categoryId: 'graffiti',
        visibility: 'published', createdAt: new Date(), updatedAt: new Date()
      });
      await setDoc(doc(db, 'posts/post-draft'), {
        ownerUid: 'user-b', text: 'Rascunho', categoryId: 'poesia',
        visibility: 'draft', createdAt: new Date(), updatedAt: new Date()
      });
    });
  });

  after(async () => {
    if (env) await env.cleanup();
  });

  beforeEach(async () => env.clearFirestore());

  it('T01 — nega leitura sem autenticação', async () => {
    const db = env.unauthenticatedContext().firestore();
    await assertFails(getDoc(doc(db, 'users/user-a')));
  });

  it('T02 — permite leitura de perfil autenticado', async () => {
    await env.withSecurityRulesDisabled(async c => {
      await setDoc(doc(c.firestore(), 'users/user-a'), {
        username: 'lima', displayName: 'Lima',
        createdAt: new Date(), updatedAt: new Date()
      });
    });
    await assertSucceeds(getDoc(doc(userA, 'users/user-a')));
  });

  it('T03 — permite criar o próprio perfil com dados válidos', async () => {
    await assertSucceeds(setDoc(doc(userA, 'users/user-a'), profile()));
  });

  it('T04 — nega criar perfil de outra pessoa', async () => {
    await assertFails(setDoc(doc(userA, 'users/user-b'), profile()));
  });

  it('T05 — permite alterar o próprio nome de exibição', async () => {
    await env.withSecurityRulesDisabled(async c => {
      await setDoc(doc(c.firestore(), 'users/user-a'), {
        username: 'lima', displayName: 'Lima',
        createdAt: new Date(), updatedAt: new Date()
      });
    });
    await assertSucceeds(updateDoc(doc(userA, 'users/user-a'), {
      displayName: 'Lima CR', updatedAt: serverTimestamp()
    }));
  });

  it('T06 — nega alterar username ou createdAt', async () => {
    await env.withSecurityRulesDisabled(async c => {
      await setDoc(doc(c.firestore(), 'users/user-a'), {
        username: 'lima', displayName: 'Lima',
        createdAt: new Date(), updatedAt: new Date()
      });
    });
    await assertFails(updateDoc(doc(userA, 'users/user-a'), {
      username: 'outro', updatedAt: serverTimestamp()
    }));
  });

  it('T07 — permite reservar username válido e livre', async () => {
    await assertSucceeds(setDoc(doc(userA, 'usernameRegistry/lima'), {
      uid: 'user-a', createdAt: serverTimestamp()
    }));
  });

  it('T08 — nega que outro usuário sobrescreva username reservado', async () => {
    await env.withSecurityRulesDisabled(async c => {
      await setDoc(doc(c.firestore(), 'usernameRegistry/lima'), {
        uid: 'user-a', createdAt: new Date()
      });
    });
    await assertFails(setDoc(doc(userB, 'usernameRegistry/lima'), {
      uid: 'user-b', createdAt: serverTimestamp()
    }));
  });

  it('T09 — nega listar o registro de usernames', async () => {
    await assertFails(getDocs(collection(userA, 'usernameRegistry')));
  });

  it('T10 — permite criar publicação própria válida', async () => {
    await assertSucceeds(setDoc(doc(userA, 'posts/post-a'), {
      ownerUid: 'user-a', text: 'Pixo é expressão', categoryId: 'graffiti',
      visibility: 'published', createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    }));
  });

  it('T11 — nega alterar publicação de outra pessoa', async () => {
    await env.withSecurityRulesDisabled(async c => {
      await setDoc(doc(c.firestore(), 'posts/post-b'), {
        ownerUid: 'user-b', text: 'Original', categoryId: 'graffiti',
        visibility: 'published', createdAt: new Date(), updatedAt: new Date()
      });
    });
    await assertFails(updateDoc(doc(userA, 'posts/post-b'), {
      text: 'Alterado', updatedAt: serverTimestamp()
    }));
  });

  it('T12 — permite ler publicação publicada', async () => {
    await env.withSecurityRulesDisabled(async c => {
      await setDoc(doc(c.firestore(), 'posts/post-public'), {
        ownerUid: 'user-b', text: 'Arte na rua', categoryId: 'graffiti',
        visibility: 'published', createdAt: new Date(), updatedAt: new Date()
      });
    });
    await assertSucceeds(getDoc(doc(userA, 'posts/post-public')));
  });

  it('T13 — nega ler rascunho de outra pessoa', async () => {
    await env.withSecurityRulesDisabled(async c => {
      await setDoc(doc(c.firestore(), 'posts/post-draft'), {
        ownerUid: 'user-b', text: 'Rascunho', categoryId: 'poesia',
        visibility: 'draft', createdAt: new Date(), updatedAt: new Date()
      });
    });
    await assertFails(getDoc(doc(userA, 'posts/post-draft')));
  });

  it('T14 — permite comentar publicação publicada', async () => {
    await env.withSecurityRulesDisabled(async c => {
      await setDoc(doc(c.firestore(), 'posts/post-public'), {
        ownerUid: 'user-b', text: 'Arte na rua', categoryId: 'graffiti',
        visibility: 'published', createdAt: new Date(), updatedAt: new Date()
      });
    });
    await assertSucceeds(setDoc(doc(userA, 'comments/comment-a'), {
      postId: 'post-public', ownerUid: 'user-a',
      text: 'Salve!', createdAt: serverTimestamp()
    }));
  });

  it('T15 — nega comentar publicação em rascunho', async () => {
    await env.withSecurityRulesDisabled(async c => {
      await setDoc(doc(c.firestore(), 'posts/post-draft'), {
        ownerUid: 'user-b', text: 'Rascunho', categoryId: 'poesia',
        visibility: 'draft', createdAt: new Date(), updatedAt: new Date()
      });
    });
    await assertFails(setDoc(doc(userA, 'comments/comment-a'), {
      postId: 'post-draft', ownerUid: 'user-a',
      text: 'Comentário', createdAt: serverTimestamp()
    }));
  });

  it('T16 — nega criação de evento por usuário comum', async () => {
    await assertFails(setDoc(doc(userA, 'events/event-a'), {
      title: 'Evento', status: 'published'
    }));
  });

  it('T17 — permite administração com custom claim confiável', async () => {
    await assertSucceeds(setDoc(doc(admin, 'events/event-a'), {
      title: 'Evento', status: 'published'
    }));
  });

  it('T18 — nega acesso a coleção não declarada', async () => {
    await assertFails(getDoc(doc(userA, 'privateData/secret')));
  });
});
