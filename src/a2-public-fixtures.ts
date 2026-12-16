import type {observeA2WindowsFixture} from './a2-windows-observer.js';

type Profile = Parameters<typeof observeA2WindowsFixture>[0];
const nonce = '5a40820cf3924bf58d7009a7c99b9e99';

export const a2PublicFixtures: ReadonlyMap<string, Profile> = new Map([
  ['--a2-packaging-review', {
    nonce, version:'v10',
    payloadSha256:'732c0ce499fb22029279981529f3ba22c0fdec5d9842c77ff0fdc35dddd094ff',
    manifestSha256:'419c8f256f0ff1bb93ba24e9c174366695d6e573ee12ad3100b729a9a57aead1',
    publicFixture:{
      task:'packaging',
      baselineSha256:'e58634c9f2936333e6aed40f146833212736ddd2170c497fb33b77e80e4823e4',
      candidateSha256:'37e9d5262c33a35c3721ab5af49ff1808d6dfa1a019846009baa772f35884c09',
    },
  }],
  ['--a2-click-review', {
    nonce, version:'v11',
    payloadSha256:'965b4ca23c2e28f537513875d15414e7efa7afac00451da40e3461f3c8fb767a',
    manifestSha256:'404c1a6b8413aa2b947258f5e799306f8cc010088c960bfe2ad7a6c054db71b2',
    publicFixture:{
      task:'click',
      baselineSha256:'23de09f2ee50e422e7f88a664c79e9bdabf04d554f4526087e4c5a4c8ad6f653',
      candidateSha256:'324931e53c19d84805b2c36c596aec4686c233f0fbe12e25da89ffa85cfab4fd',
    },
  }],
  ['--a2-click-cancel-review', {
    nonce, version:'v14',
    payloadSha256:'f268289f6522c281b8d76fcebaf2d5e1865c6232199bfe13b8a6c2beeb878282',
    manifestSha256:'47f24ef563c0a2c63caa49601249021eaf73831bc0d85bede9d4e0a1e282f96b',
    publicFixture:{
      task:'click',
      baselineSha256:'23de09f2ee50e422e7f88a664c79e9bdabf04d554f4526087e4c5a4c8ad6f653',
      candidateSha256:'324931e53c19d84805b2c36c596aec4686c233f0fbe12e25da89ffa85cfab4fd',
    },
  }],
  ['--a2-click-restart-review', {
    nonce, version:'v15',
    payloadSha256:'e67f668bd1550e9ff6b51d3a299bacc6bb627170d6f7a9f1618a4c6120418991',
    manifestSha256:'17abb116fd94a8c46e016aaf37285c695846a256ee03b646b0f122ffa6639a1a',
    publicFixture:{
      task:'click',
      baselineSha256:'23de09f2ee50e422e7f88a664c79e9bdabf04d554f4526087e4c5a4c8ad6f653',
      candidateSha256:'324931e53c19d84805b2c36c596aec4686c233f0fbe12e25da89ffa85cfab4fd',
    },
  }],
  ['--a2-click-failure-review', {
    nonce, version:'v16',
    payloadSha256:'63cbaa1df66f9e572d54828362af9a162265b14c9f1c59509375d4e1cd00c020',
    manifestSha256:'d27b763ca47de7fb9698b71f13111b9bd7f028f292d937a9be6aba4ad27d0038',
    publicFixture:{
      task:'click',
      baselineSha256:'23de09f2ee50e422e7f88a664c79e9bdabf04d554f4526087e4c5a4c8ad6f653',
      candidateSha256:'db9c3699dc6a3218774743e0c68c45148a39855a3fc402c2d858674b2a96a6fc',
      expectedFailedChecks:[false,true,true],
    },
  }],
  ['--a2-click-repair-review', {
    nonce, version:'v17',
    payloadSha256:'01fbab01fe745421e45b1b886bf43447e9378c4982c2ab20039624347e3ad12c',
    manifestSha256:'7ad88d3a6129b12bf5851b5bea79196eaf4e69b6f62e40082430aec9c0bf140c',
    publicFixture:{
      task:'click',
      baselineSha256:'23de09f2ee50e422e7f88a664c79e9bdabf04d554f4526087e4c5a4c8ad6f653',
      candidateSha256:'324931e53c19d84805b2c36c596aec4686c233f0fbe12e25da89ffa85cfab4fd',
    },
  }],
  ['--a2-click-live-repair', {
    nonce, version:'v18',
    payloadSha256:'f286e2050cae648a81cbd6fb0c4bec1fda992f17e9bfd9d1377c40d65a4f13b9',
    manifestSha256:'a9e304d1026bca022504ae2715b078f77cb09a982701b65d0829f7c7de4cd819',
    publicFixture:{
      task:'click',
      baselineSha256:'23de09f2ee50e422e7f88a664c79e9bdabf04d554f4526087e4c5a4c8ad6f653',
      candidateSha256:'324931e53c19d84805b2c36c596aec4686c233f0fbe12e25da89ffa85cfab4fd',
    },
  }],
]);
