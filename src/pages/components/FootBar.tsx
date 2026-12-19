/*
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */
import { getText as i18n } from '#libs/i18n'
import useDrinkIcon from '#pages/hooks/useDrinkIcon'
import Links, { UtmContent, UtmSource, withUtm } from '#pages/links'
import { StarIcon } from '@chakra-ui/icons'
import { Box, Button, HStack, Icon, Link, Text } from '@chakra-ui/react'
import React from 'react'

const FootBar = () => {
  const drinkIcon = useDrinkIcon()
  return (
    <Box
      position={'sticky'}
      bottom={0}
      width={'full'}
      fontSize={['1rem', '1rem', '1.5rem']}
      p={'0.5em'}
      bg={'brand.blue'}
    >
      <HStack justify={'center'} spacing={[4, 4, 4, 8]}>
        <Text>
          {i18n('Do you like Media Harvest?', 'options:footBar:text')}
        </Text>
        <Link
          href={withUtm(Links.store, {
            source: UtmSource.Options,
            content: UtmContent.RateButton,
          })}
          _hover={{ textDecoration: 'none' }}
          isExternal
        >
          <Button
            colorScheme={'brand.yellow'}
            color={'white'}
            rightIcon={<StarIcon />}
            data-testid="rate-button"
          >
            {i18n('Rate it', 'options:footBar:button')}
          </Button>
        </Link>
        <Text>{i18n('or', 'options:footBar:text')}</Text>
        <Link
          href={withUtm(Links.koFi, {
            source: UtmSource.Options,
            content: UtmContent.SupportButton,
          })}
          _hover={{ textDecoration: 'none' }}
          isExternal
        >
          <Button
            colorScheme={'brand.pink'}
            color={'white'}
            rightIcon={<Icon as={drinkIcon} />}
            data-testid="coffee-button"
          >
            {i18n('Buy me a coffee', 'options:footBar:button')}
          </Button>
        </Link>
      </HStack>
    </Box>
  )
}

export default FootBar
