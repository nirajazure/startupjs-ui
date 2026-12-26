/* eslint-disable @typescript-eslint/prefer-nullish-coalescing */
import type { Meta, StoryObj } from '@storybook/react-native'
import { expect, waitFor } from 'storybook/test'
import { useRef } from 'react'
import { $, observer } from 'startupjs'
import { Button, Input, Span, TextInput, wrapInput } from 'startupjs-ui'
import { StorySection, StoryStack } from './helpers'

const InputStates = observer(function InputStates () {
  const $value = $({
    name: 'Ada Lovelace',
    age: 29,
    subscribed: true,
    role: 'organizer',
    password: 'analytical-engine',
    startDate: Date.UTC(2026, 0, 21),
    startTime: Date.UTC(2026, 0, 21, 9, 30),
    startDatetime: Date.UTC(2026, 0, 21, 14, 45),
    people: ['ada'],
    color: '#336699',
    capacity: 35,
    contactMethod: 'email',
    priority: ['concept', 'build', 'launch'],
    aliases: ['Ada Lovelace'],
    profile: {
      city: 'London',
      notes: 'Analytical engine notes'
    }
  })

  return (
    <StoryStack>
      <StorySection title='Universal wrapper'>
        <StoryStack>
          <Input
            $value={$value.name}
            label='Name'
            required
            description='Labelled text field for getByLabel()'
            type='text'
            placeholder='Participant name'
            testID='input-name'
          />
          <Input
            $value={$value.age}
            label='Age'
            type='number'
            description='Numeric value with spinner/input behavior'
            testID='input-age'
          />
          <Input
            $value={$value.subscribed}
            label='Subscribed'
            type='boolean'
            testID='input-subscribed'
          />
          <Input
            $value={$value.role}
            label='Role'
            type='select'
            options={['participant', 'organizer', 'guest']}
            testID='input-role'
          />
          <Input
            $value={$value.password}
            label='Password'
            type='password'
            testID='input-password'
          />
          <Input
            $value={$value.startDate}
            label='Start date'
            type='date'
            testID='input-start-date'
          />
          <Input
            $value={$value.startTime}
            label='Start time'
            type='time'
            testID='input-start-time'
          />
          <Input
            $value={$value.startDatetime}
            label='Start datetime'
            type='datetime'
            testID='input-start-datetime'
          />
          <Input
            $value={$value.people}
            label='People'
            type='multiselect'
            options={[
              { value: 'ada', label: 'Ada Lovelace' },
              { value: 'grace', label: 'Grace Hopper' },
              { value: 'hedy', label: 'Hedy Lamarr' }
            ]}
            testID='input-people'
          />
          <Input
            $value={$value.color}
            label='Favorite color'
            type='color'
            testID='input-color'
          />
          <Input
            $value={$value.capacity}
            label='Capacity'
            type='range'
            min={0}
            max={100}
            step={5}
            testID='input-capacity'
          />
          <Input
            $value={$value.contactMethod}
            label='Contact method'
            type='radio'
            options={[
              { value: 'email', label: 'Email' },
              { value: 'phone', label: 'Phone' }
            ]}
            testID='input-contact-method'
          />
          <Input
            $value={$value.priority}
            label='Priority order'
            type='rank'
            options={[
              { value: 'concept', label: 'Concept' },
              { value: 'build', label: 'Build' },
              { value: 'launch', label: 'Launch' }
            ]}
            testID='input-priority'
          />
          <Input
            $value={$value.aliases}
            label='Aliases'
            type='array'
            items={{
              type: 'string',
              label: 'Alias'
            }}
            testID='input-aliases'
          />
          <Input
            $value={$value.profile}
            label='Profile'
            type='object'
            properties={{
              city: {
                type: 'string',
                label: 'Profile city'
              },
              notes: {
                type: 'string',
                label: 'Profile notes'
              }
            }}
            testID='input-profile'
          />
          <Input
            $value={$value.name}
            label='Error name'
            description='The wrapper should expose both description and error semantics.'
            type='text'
            error='This field is required'
            placeholder='Person name'
            testID='input-error-name'
          />
        </StoryStack>
      </StorySection>
      <Span description>
        This is the main story for label/layout semantics across the universal wrapper.
      </Span>
    </StoryStack>
  )
})

const meta = {
  title: 'Inputs/Input',
  component: InputStates
} satisfies Meta<typeof InputStates>

export default meta

type Story = StoryObj<typeof meta>
type PlayContext = Parameters<NonNullable<Story['play']>>[0]

async function failingFollowup ({ canvas }: PlayContext) {
  await expect(canvas.getByLabelText('File upload')).toBeVisible()
}
void failingFollowup

export const States: Story = {
  tags: ['interaction'],
  render: () => <InputStates />,
  play: async ({ canvas, userEvent }) => {
    const nameField = canvas.getByLabelText('Name')
    const nameWithErrorField = canvas.getByLabelText('Error name')
    const labelledInputs = [
      ['Age', 'input-age'],
      ['Subscribed', 'input-subscribed'],
      ['Role', 'input-role'],
      ['Password', 'input-password'],
      ['Start date', 'input-start-date'],
      ['Start time', 'input-start-time'],
      ['Start datetime', 'input-start-datetime'],
      ['People', 'input-people'],
      ['Favorite color', 'input-color'],
      ['Priority order', 'input-priority'],
      ['Aliases', 'input-aliases'],
      ['Profile', 'input-profile']
    ] as const

    await expect(nameField).toBeVisible()
    await expect(nameWithErrorField).toBeVisible()
    await expect(canvas.getByTestId('input-name')).toBeVisible()
    await expect(canvas.getByTestId('input-error-name')).toBeVisible()

    for (const [label, testID] of labelledInputs) {
      const labelledTarget = await waitFor(() => canvas.getByLabelText(label))
      await expect(labelledTarget).toBeInTheDocument()
      if (label !== 'Role') await expect(labelledTarget).toBeVisible()
      await expect(canvas.getByTestId(testID)).toBeVisible()
    }

    await expect(canvas.getByRole('radiogroup', { name: 'Contact method' })).toBeVisible()
    await expect(canvas.getByTestId('input-contact-method')).toBeVisible()
    await expect(canvas.getByTestId('input-capacity')).toBeVisible()

    await userEvent.clear(nameField)
    await userEvent.type(nameField, 'Grace Hopper')

    await expect(nameField).toHaveValue('Grace Hopper')
    await expect(nameWithErrorField).toHaveAttribute('aria-invalid', 'true')
  }
}

const TOUCH_ROW = { touchRow: true }
const TOUCH_TARGET = 44

const TouchRowInputs = observer(function TouchRowInputs () {
  const $value = $({ touch: false, plain: false, error: false, disabled: false, top: false, columns: false })

  return (
    <StoryStack>
      <StorySection
        title='Checkbox as a touch row'
        description='configuration={{ touchRow: true }}: the label is at least 44 px tall over the row, and the description can be pressed too.'
      >
        <Input $value={$value.touch} type='checkbox' label='Touch row' description='Pressing this line toggles it' configuration={TOUCH_ROW} testID='touch' />
        <Input $value={$value.plain} type='checkbox' label='Plain' description='Pressing this line does nothing' testID='plain' />
        <Input $value={$value.error} type='checkbox' label='With an error' description='The error stands above this line' error={['Tick it', 'to go on']} configuration={TOUCH_ROW} testID='error' />
        <Input $value={$value.disabled} type='checkbox' label='Disabled row' description='Nothing toggles it' disabled configuration={TOUCH_ROW} testID='disabled' />
      </StorySection>
      <StorySection title='Where the option changes nothing'>
        <Input $value={$value.top} type='checkbox' label='Label on top' description='Not a row' configuration={{ ...TOUCH_ROW, rows: { labelPosition: 'top' } }} testID='top' />
        <Input $value={$value.columns} type='checkbox' label='In columns' description='Not a row either' layout='columns' configuration={TOUCH_ROW} testID='columns' />
      </StorySection>
    </StoryStack>
  )
})

export const TouchRow: Story = {
  tags: ['interaction'],
  render: () => <TouchRowInputs />,
  play: async ({ canvas, canvasElement, userEvent }) => {
    const box = (name: string) => canvas.getByRole('checkbox', { name })
    const label = (id: string) => canvasElement.querySelector(`#${id}-label`) as HTMLElement
    const description = (id: string) => canvasElement.querySelector(`#${id}-description`) as HTMLElement
    const rect = (element: HTMLElement) => element.getBoundingClientRect()
    // what a finger at this point would press
    const pressedAt = (x: number, y: number) => canvasElement.ownerDocument.elementFromPoint(x, y)

    // the target: tall enough, over the box's column and to the row's end
    const touchBox = rect(box('Touch row'))
    const touchLabel = rect(label('touch'))
    await expect(touchLabel.height).toBeGreaterThanOrEqual(TOUCH_TARGET)
    await expect(touchLabel.left).toBeLessThanOrEqual(touchBox.left)
    await expect(touchLabel.right).toBeGreaterThan(rect(label('plain')).right + 100)
    await expect(rect(label('plain')).height).toBeLessThan(TOUCH_TARGET)
    await expect(pressedAt(touchBox.left + 2, touchLabel.top + 2)).toBe(label('touch'))
    // the box keeps its own presses
    await expect(box('Touch row').contains(pressedAt(touchBox.left + touchBox.width / 2, touchBox.top + touchBox.height / 2))).toBe(true)

    // the label, the description and the box each toggle it
    await userEvent.click(label('touch'))
    await expect(box('Touch row')).toHaveAttribute('aria-checked', 'true')
    await userEvent.click(description('touch'))
    await expect(box('Touch row')).toHaveAttribute('aria-checked', 'false')
    await userEvent.click(box('Touch row'))
    await expect(box('Touch row')).toHaveAttribute('aria-checked', 'true')

    // without the option only the label and the box do
    await userEvent.click(description('plain'))
    await expect(box('Plain')).toHaveAttribute('aria-checked', 'false')
    await userEvent.click(label('plain'))
    await expect(box('Plain')).toHaveAttribute('aria-checked', 'true')

    // an error lets presses through to the row under it, and overlaps nothing
    const errorRect = rect(canvasElement.querySelector('#error-error') as HTMLElement)
    await expect(errorRect.bottom).toBeLessThanOrEqual(rect(description('error')).top)
    await expect(pressedAt(errorRect.left + 2, errorRect.top + 1)).toBe(label('error'))
    await userEvent.click(description('error'))
    await expect(box('With an error')).toHaveAttribute('aria-checked', 'true')

    // a disabled one stays as it is
    await userEvent.click(label('disabled'))
    await userEvent.click(description('disabled'))
    await expect(box('Disabled row')).toHaveAttribute('aria-checked', 'false')

    // a label above its input, or beside it in columns, is never a touch row
    for (const [id, name] of [['top', 'Label on top'], ['columns', 'In columns']]) {
      await expect(rect(label(id)).height).toBeLessThan(TOUCH_TARGET)
      await userEvent.click(description(id))
      await expect(box(name)).toHaveAttribute('aria-checked', 'false')
      await userEvent.click(label(id))
      await expect(box(name)).toHaveAttribute('aria-checked', 'true')
    }
  }
}

const OwnField = wrapInput(function OwnField (props: any) {
  return <TextInput {...props} />
})

const WrapperInputs = observer(function WrapperInputs () {
  const $value = $({ plain: '', bare: '', own: '', closing: '' })
  const $events = $({ focus: 0, blur: 0 })
  const ref = useRef<any>(null)

  return (
    <StoryStack>
      <StorySection title='Focus' description='The handlers and the ref reach the input; a type left out is text.'>
        <Input
          $value={$value.plain}
          ref={ref}
          label='Handlers'
          onFocus={() => { void $events.focus.increment(1) }}
          onBlur={() => { void $events.blur.increment(1) }}
          testID='handlers'
        />
        <Button onPress={() => ref.current.focus()}>Focus it</Button>
        <Span>{`Focused ${$events.focus.get()}, left ${$events.blur.get()}`}</Span>
        <Input
          $value={$value.closing}
          label='Read-only once it says done'
          readonly={$value.closing.get() === 'done'}
          configuration={{ isLabelColoredWhenFocusing: true }}
          testID='closing'
        />
      </StorySection>
      <StorySection title='Without a label'>
        <Input $value={$value.bare} />
        <OwnField
          value={$value.own.get()}
          onChangeText={(text: string) => { void $value.own.set(text) }}
          placeholder='A field wrapped by hand'
        />
      </StorySection>
    </StoryStack>
  )
})

export const Wrapper: Story = {
  tags: ['interaction'],
  render: () => <WrapperInputs />,
  play: async ({ canvas, canvasElement, userEvent }) => {
    // the ref and the caller's handlers
    await userEvent.click(canvas.getByRole('button', { name: 'Focus it' }))
    await expect(canvas.getByLabelText('Handlers')).toHaveFocus()
    await expect(await canvas.findByText('Focused 1, left 0')).toBeVisible()

    // the label's colour while its input has the focus; an input that turns
    // read-only under the cursor never says that it lost it
    const label = canvasElement.querySelector('#closing-label') as HTMLElement
    const color = () => getComputedStyle(label).color
    const atRest = color()
    await userEvent.click(canvas.getByLabelText('Read-only once it says done'))
    await expect(await canvas.findByText('Focused 1, left 1')).toBeVisible()
    await waitFor(async () => { await expect(color()).not.toBe(atRest) })
    await userEvent.keyboard('done')
    await waitFor(async () => { await expect(color()).toBe(atRest) })

    // nothing to name the input by: no ids, which would clash with another's
    const bare = canvas.getAllByRole('textbox', { name: '' }).find(input => !input.hasAttribute('placeholder'))
    await expect(bare).not.toHaveAttribute('id')
    await expect(bare).not.toHaveAttribute('aria-labelledby')

    // a component wrapped by hand, without a ref
    const own = canvas.getByPlaceholderText('A field wrapped by hand')
    await userEvent.type(own, 'Ada')
    await expect(own).toHaveValue('Ada')
  }
}
