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
    nonce, version:'v21', cooperativeCancellation:true,
    payloadSha256:'d342a7e642b28d4e3d71a0b9bf69d90bfe92d26fbf15756d5ae38c9fc0598433',
    manifestSha256:'a7e7cefb7277850f7649e1339f851cfda8a162405279fd1bc76d85f394a3b29c',
    publicFixture:{
      task:'click',
      baselineSha256:'23de09f2ee50e422e7f88a664c79e9bdabf04d554f4526087e4c5a4c8ad6f653',
      candidateSha256:'324931e53c19d84805b2c36c596aec4686c233f0fbe12e25da89ffa85cfab4fd',
    },
  }],
  ['--a2-click-restart-review', {
    nonce, version:'v22',
    payloadSha256:'2c0be761f673d687c0eaaa3e7cacd7df74e6f7ca22c67488b6d6f798ce7e392b',
    manifestSha256:'a4fca863c73ef8823c085d3a92e37744f4e35a6b754d2baf6921a99071bb5c0d',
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
    nonce, version:'v20',
    payloadSha256:'aa619027829235df859a106f16c618dcf3d1b01b8e8030e4fa475a56c2257ab7',
    manifestSha256:'4606ac2076e4ddff4787bf1b0afd72f46c6daff2b114d074096055f88aa7ef78',
    publicFixture:{
      task:'click',
      baselineSha256:'23de09f2ee50e422e7f88a664c79e9bdabf04d554f4526087e4c5a4c8ad6f653',
      candidateSha256:'324931e53c19d84805b2c36c596aec4686c233f0fbe12e25da89ffa85cfab4fd',
    },
  }],
]);
