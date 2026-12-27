import { describe, expect, it } from 'vitest'
import { bringsFamily, isAbout } from '../../shared/about.ts'

describe('a question about her story', () => {
  it('names somebody or something from the box', () => {
    expect(isAbout('बाघ कहाँ गया?', 'बाघ आ गया', 'hi-IN')).toBe(true)
    expect(isAbout('ಮೊಸಳೆ ಹಲ್ಲು ಏಕೆ ಉಜ್ಜುತ್ತಿದೆ?', 'ಮೊಸಳೆ ಹಲ್ಲು ಉಜ್ಜುತ್ತಿದೆ', 'kn-IN')).toBe(true)
    // Another ending on the same word.
    expect(isAbout('ਚੂਹਾ ਕੀ ਕਰੇਗਾ?', 'ਚੂਹੇ ਨੇ ਰੋਟੀ ਚੁੱਕ ਲਈ', 'pa-IN')).toBe(true)
    expect(isAbout('Where does the crab go?', 'A crab is driving the bus', 'en-IN')).toBe(true)
  })
  it('is not "What will do?", which shares only small words or the verb', () => {
    expect(isAbout('কী করবে?', 'বাঘ এসে গেছে', 'bn-IN')).toBe(false)
    expect(isAbout('എന്ത് ചെയ്യും?', 'മയിൽ എന്റെ തൊപ്പി കൊത്തി', 'ml-IN')).toBe(false)
    expect(isAbout('ఎందుకు నవ్వుతున్నారు?', 'కాకి నవ్వింది', 'te-IN')).toBe(false)
  })
  it('does not take a cry for a mother', () => {
    expect(isAbout('কী করবে মা?', 'ওহ, মা!', 'bn-IN')).toBe(false)
    expect(bringsFamily('কী করবে মা?', ['ওহ, মা!'], 'bn-IN')).toBe(true)
    expect(bringsFamily('মা কী করবে?', ['মা রান্না করছে'], 'bn-IN')).toBe(false)
    expect(isAbout('মা কী করবে?', 'মা রান্না করছে', 'bn-IN')).toBe(true)
    expect(bringsFamily('What did Grandpa see?', ['Grandpa drank it'], 'en-IN')).toBe(false)
  })
})
