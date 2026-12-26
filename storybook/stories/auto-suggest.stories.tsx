/* eslint-disable @typescript-eslint/prefer-nullish-coalescing */
import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-native'
import { expect, fireEvent, fn, screen, userEvent, waitFor, within } from 'storybook/test'
import { AutoSuggest, Span } from 'startupjs-ui'
import { StorySection, StoryStack } from './helpers'

const OPTIONS = [
  { value: 'ada', label: 'Ada Lovelace' },
  { value: 'grace', label: 'Grace Hopper' },
  { value: 'hedy', label: 'Hedy Lamarr' }
]

function AutoSuggestStates () {
  const [value, setValue] = useState<string | null>('ada')
  const [loadingValue, setLoadingValue] = useState<string | null>(null)

  return (
    <StoryStack>
      <StorySection
        title='Search and pick'
        description='The popover opens on focus and filters options as you type.'
      >
        <AutoSuggest
          options={OPTIONS}
          value={value}
          placeholder='Search participants'
          aria-label='Participant search'
          onChange={setValue}
        />
        <Span>{`Selected participant: ${value ?? 'none'}`}</Span>
      </StorySection>
      <StorySection
        title='Loading state'
        description='Useful for async option fetching and spinner visibility.'
      >
        <AutoSuggest
          options={OPTIONS}
          value={loadingValue}
          placeholder='Loading people...'
          isLoading
          onChange={setLoadingValue}
        />
      </StorySection>
      <Span description>
        This story is mostly about overlay behavior, filtering, and keyboard navigation.
      </Span>
    </StoryStack>
  )
}

const meta = {
  title: 'Inputs/AutoSuggest',
  component: AutoSuggestStates
} satisfies Meta<typeof AutoSuggestStates>

export default meta

type Story = StoryObj<typeof meta>
type PlayContext = Parameters<NonNullable<Story['play']>>[0]

async function failingFollowup ({ canvas }: PlayContext) {
  await expect(canvas.getByRole('combobox', { name: 'Loading people...' })).toBeVisible()
}
void failingFollowup

export const States: Story = {
  tags: ['interaction'],
  render: () => <AutoSuggestStates />,
  play: async ({ canvas }) => {
    const searchInput = canvas.getByRole('combobox', { name: 'Participant search' })
    const loadingInput = canvas.getByRole('combobox', { name: 'Loading people...' })

    await expect(searchInput).toHaveAttribute('aria-expanded', 'false')
    await expect(loadingInput).toBeVisible()
    await expect(canvas.getByText('Selected participant: ada')).toBeVisible()
    await userEvent.clear(searchInput)
    await userEvent.type(searchInput, 'Gra')
    await expect(searchInput).toHaveAttribute('aria-expanded', 'true')

    const listbox = await waitFor(() => screen.getByRole('listbox'))
    const graceOption = await waitFor(() => screen.getByRole('option', { name: 'Grace Hopper' }))
    await expect(listbox).toBeVisible()
    await expect(graceOption).toHaveAttribute('aria-selected', 'false')

    await userEvent.click(graceOption)
    await expect(canvas.getByText('Selected participant: grace')).toBeVisible()
    await expect(canvas.getByRole('progressbar')).toBeVisible()
  }
}

const CITIES = ['Berlin', 'Lisbon', 'Madrid', 'Oslo', 'Paris', 'Prague', 'Rome', 'Vienna']
const onDismiss = fn()
const onScrollEnd = fn()
const onChangeText = fn()

function Cities (props: Partial<Parameters<typeof AutoSuggest>[0]>) {
  const [value, setValue] = useState<string | undefined>()

  return (
    <StoryStack>
      <AutoSuggest
        options={CITIES}
        value={value}
        placeholder='Search cities'
        onChange={setValue}
        onDismiss={onDismiss}
        {...props}
      />
      <Span>{`Selected city: ${value ?? 'none'}`}</Span>
    </StoryStack>
  )
}

// opens the list and returns the input
async function openCities (canvas: PlayContext['canvas']): Promise<HTMLElement> {
  onDismiss.mockClear()
  const input = canvas.getByRole('combobox', { name: 'Search cities' })
  await userEvent.click(input)
  await expect(input).toHaveFocus()
  await waitFor(() => expect(screen.getByRole('option', { name: 'Berlin' })).toBeVisible())
  return input
}

// the overlay behind the list: drawn just before the popover the list is in
function getOverlay (): Element {
  let node: Element | null = screen.getByRole('listbox')
  while (node != null && node.previousElementSibling?.matches('[tabindex]') !== true) node = node.parentElement
  const overlay = node?.previousElementSibling
  if (overlay == null) throw Error('No overlay')
  return overlay
}

export const PressLetGoOverList: Story = {
  tags: ['interaction'],
  render: () => <Cities />,
  play: async ({ canvas }) => {
    const input = await openCities(canvas)
    await userEvent.pointer([
      { keys: '[MouseLeft>]', target: getOverlay() },
      { target: screen.getByRole('listbox') },
      { keys: '[/MouseLeft]', target: screen.getByRole('listbox') }
    ])

    await expect(input).toHaveAttribute('aria-expanded', 'true')
    await expect(onDismiss).not.toHaveBeenCalled()
    await expect(input).toHaveFocus()
    await userEvent.keyboard('{ArrowDown}{ArrowDown}{Enter}')
    await expect(canvas.getByText('Selected city: Lisbon')).toBeVisible()
    await expect(input).toHaveAttribute('aria-expanded', 'false')
  }
}

export const PressOutside: Story = {
  tags: ['interaction'],
  render: () => <Cities />,
  play: async ({ canvas }) => {
    const input = await openCities(canvas)
    await userEvent.type(input, 'Ma')
    await waitFor(() => expect(screen.queryByRole('option', { name: 'Berlin' })).toBeNull())
    await userEvent.click(getOverlay())

    await expect(input).toHaveAttribute('aria-expanded', 'false')
    await expect(onDismiss).toHaveBeenCalledTimes(1)
    await expect(input).not.toHaveFocus()
    await expect(input).toHaveValue('')
    await waitFor(() => expect(screen.queryByRole('listbox')).toBeNull())
  }
}

export const KeysAndClear: Story = {
  tags: ['interaction'],
  render: () => <Cities style={{ maxWidth: 240 }} onChangeText={onChangeText} />,
  play: async ({ canvas }) => {
    onChangeText.mockClear()
    const input = await openCities(canvas)
    await userEvent.keyboard('{Enter}{ArrowUp}{ArrowDown}{ArrowUp}{ArrowUp}{Enter}')
    await expect(canvas.getByText('Selected city: Rome')).toBeVisible()
    await expect(input).toHaveValue('Rome')

    await userEvent.clear(input)
    await expect(onChangeText).toHaveBeenLastCalledWith('')
    await expect(canvas.getByText('Selected city: none')).toBeVisible()

    await userEvent.keyboard('{ArrowDown}{Enter}')
    await expect(canvas.getByText('Selected city: Berlin')).toBeVisible()
    const field = input.parentElement
    if (field == null) throw Error('No field')
    await userEvent.click(within(field).getByRole('button'))
    await expect(canvas.getByText('Selected city: none')).toBeVisible()
  }
}

export const OwnRowsAndScroll: Story = {
  tags: ['interaction'],
  render: () => (
    <Cities
      style={{ width: 200, height: 80 }}
      renderItem={(item, index, highlighted) => <Span>{`${index === highlighted ? '> ' : ''}City ${String(item)}`}</Span>}
      onScrollEnd={onScrollEnd}
    />
  ),
  play: async ({ canvas }) => {
    onScrollEnd.mockClear()
    const input = canvas.getByRole('combobox', { name: 'Search cities' })
    await userEvent.click(input)
    await waitFor(() => expect(screen.getByText('City Berlin')).toBeVisible())
    await userEvent.keyboard('{ArrowDown}')
    await expect(screen.getByText('> City Berlin')).toBeVisible()

    const scroller = Array.from(screen.getByRole('listbox').querySelectorAll<HTMLElement>('*'))
      .find(node => node.scrollHeight > node.clientHeight + 1 && getComputedStyle(node).overflowY !== 'visible')
    if (scroller == null) throw Error('No scroller')
    scroller.scrollTop = 10
    fireEvent.scroll(scroller)
    await expect(onScrollEnd).not.toHaveBeenCalled()
    await waitFor(() => {
      scroller.scrollTop = scroller.scrollHeight
      fireEvent.scroll(scroller)
      return expect(onScrollEnd).toHaveBeenCalled()
    })
    await userEvent.click(screen.getByText('City Vienna'))
    await expect(canvas.getByText('Selected city: Vienna')).toBeVisible()
  }
}

export const WithoutHandlers: Story = {
  tags: ['interaction'],
  render: () => (
    <StoryStack>
      <Span nativeID='auto-suggest-label'>Named by its label</Span>
      <AutoSuggest options={[null as any, 'Berlin']} aria-labelledby='auto-suggest-label' />
      <AutoSuggest placeholder={null as any} testID='without-name' size='l' disabled value='Berlin' />
    </StoryStack>
  ),
  play: async ({ canvas }) => {
    const input = canvas.getByRole('combobox', { name: 'Named by its label' })
    await userEvent.type(input, 'B')
    await userEvent.clear(input)
    await userEvent.click(await waitFor(() => screen.getByRole('option', { name: 'Berlin' })))
    await expect(input).toHaveAttribute('aria-expanded', 'false')
    await expect(canvas.getByTestId('without-name')).not.toHaveAttribute('aria-label')
  }
}
