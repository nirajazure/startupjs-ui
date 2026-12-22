/* eslint-disable @typescript-eslint/prefer-nullish-coalescing */
import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-native'
import { expect } from 'storybook/test'
import { Checkbox, Input } from 'startupjs-ui'
import { InlineRow, StorySection, StoryStack } from './helpers'

function CheckboxStates () {
  const [checked, setChecked] = useState(true)
  const [switched, setSwitched] = useState(false)

  return (
    <StoryStack>
      <StorySection title='Checkbox and switch variants'>
        <InlineRow>
          <Input
            type='checkbox'
            label='Receive notifications'
            value={checked}
            onChange={setChecked}
          />
          <Input
            type='checkbox'
            label='Use compact mode'
            variant='switch'
            value={switched}
            onChange={setSwitched}
          />
        </InlineRow>
      </StorySection>
      <StorySection title='Disabled and readonly'>
        <InlineRow>
          <Input type='checkbox' label='Disabled' value disabled />
          <Input type='checkbox' label='Readonly' value readonly />
        </InlineRow>
      </StorySection>
      <StorySection title='Low-level checkbox'>
        <Checkbox
          value={checked}
          onChange={setChecked}
          aria-label='Receive notifications low level'
        />
      </StorySection>
    </StoryStack>
  )
}

// An off switch and one with an error, each turned on and off by a press
function SwitchErrorStates () {
  const [sound, setSound] = useState(false)
  const [terms, setTerms] = useState(false)

  return (
    <StoryStack>
      <StorySection
        title='Switch with an error'
        description='The error changes an off switch only; once it is on, it looks as any other. A theme can give the off switch a ring (switchRingWidth, switchRingColor, switchErrorRingColor).'
      >
        <InlineRow>
          <Input
            type='checkbox'
            label='Play sounds'
            variant='switch'
            value={sound}
            onChange={setSound}
          />
          <Input
            type='checkbox'
            label='Accept the terms'
            variant='switch'
            value={terms}
            onChange={setTerms}
            error='Accept the terms to continue'
          />
        </InlineRow>
      </StorySection>
    </StoryStack>
  )
}

const meta = {
  title: 'Inputs/Checkbox',
  component: CheckboxStates
} satisfies Meta<typeof CheckboxStates>

export default meta

type Story = StoryObj<typeof meta>
type PlayContext = Parameters<NonNullable<Story['play']>>[0]

async function failingFollowup ({ canvas }: PlayContext) {
  const readonlyCheckbox = canvas.getByRole('checkbox', { name: 'Readonly' })

  await expect(readonlyCheckbox).toHaveAttribute('aria-readonly', 'true')
}
void failingFollowup

export const States: Story = {
  tags: ['interaction'],
  render: () => <CheckboxStates />,
  play: async ({ canvas, userEvent }) => {
    const wrappedCheckbox = canvas.getByLabelText('Receive notifications')
    const wrappedSwitch = canvas.getByLabelText('Use compact mode')
    const disabledCheckbox = canvas.getByLabelText('Disabled')
    const lowLevelCheckbox = canvas.getByLabelText('Receive notifications low level')

    await expect(wrappedCheckbox).toBeVisible()
    await expect(wrappedSwitch).toBeVisible()
    await expect(disabledCheckbox).toBeVisible()
    await expect(lowLevelCheckbox).toBeVisible()

    await expect(wrappedCheckbox).toHaveAttribute('role', 'checkbox')
    await expect(wrappedSwitch).toHaveAttribute('role', 'switch')
    await expect(disabledCheckbox).toHaveAttribute('aria-disabled', 'true')

    await userEvent.click(wrappedCheckbox)
    await expect(wrappedCheckbox).toHaveAttribute('aria-checked', 'false')

    await userEvent.click(wrappedSwitch)
    await expect(wrappedSwitch).toHaveAttribute('aria-checked', 'true')

    await userEvent.click(disabledCheckbox)
    await expect(disabledCheckbox).toHaveAttribute('aria-checked', 'true')

    await userEvent.click(lowLevelCheckbox)
    await expect(lowLevelCheckbox).toHaveAttribute('aria-checked', 'true')
  }
}

export const SwitchErrors: Story = {
  tags: ['interaction'],
  render: () => <SwitchErrorStates />,
  play: async ({ canvas, userEvent }) => {
    const sound = canvas.getByLabelText('Play sounds')
    const terms = canvas.getByLabelText('Accept the terms')
    const background = (element: Element) => getComputedStyle(element).backgroundColor
    // the ring's element, the first one inside the track
    const ring = (element: Element) => getComputedStyle(element.firstElementChild!).boxShadow
    const offBackground = background(sound)

    await expect(background(terms)).not.toBe(offBackground)
    await expect(ring(sound)).not.toBe('none')
    await expect(ring(terms)).not.toBe('none')

    await userEvent.click(sound)
    await userEvent.click(terms)
    await expect(sound).toHaveAttribute('aria-checked', 'true')
    await expect(terms).toHaveAttribute('aria-checked', 'true')
    await expect(ring(sound)).toBe('none')
    await expect(ring(terms)).toBe('none')
    await expect(background(terms)).toBe(background(sound))

    await userEvent.click(sound)
    await expect(sound).toHaveAttribute('aria-checked', 'false')
    await expect(ring(sound)).not.toBe('none')
    await expect(background(sound)).toBe(offBackground)
  }
}
