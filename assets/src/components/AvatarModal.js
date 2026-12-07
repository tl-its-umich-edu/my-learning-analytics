import { useState, useEffect } from 'react'
import { styled } from '@mui/material/styles'
import Box from '@mui/material/Box'
import Grid from '@mui/material/Grid'
import Divider from '@mui/material/Divider'
import Typography from '@mui/material/Typography'
import Avatar from '@mui/material/Avatar'
import Stack from '@mui/material/Stack'
import Link from '@mui/material/Link'
import List from '@mui/material/List'
import ListItemButton from '@mui/material/ListItemButton'
import ListItemIcon from '@mui/material/ListItemIcon'
import ListItemText from '@mui/material/ListItemText'
import DialogTitle from '@mui/material/DialogTitle'
import Dialog from '@mui/material/Dialog'
import LogoutIcon from '@mui/icons-material/ExitToApp'
import HelpOutlineIcon from '@mui/icons-material/HelpOutlineOutlined'
import Lock from '@mui/icons-material/Lock'
import Launch from '@mui/icons-material/Launch'
import Cookie from 'js-cookie'
import { viewHelpURLs } from '../globals'

const PREFIX = 'AvatarModal'

const classes = {
  root: `${PREFIX}-root`,
  typography: `${PREFIX}-typography`,
  avatar: `${PREFIX}-avatar`,
  link: `${PREFIX}-link`,
  text: `${PREFIX}-text`
}

const Root = styled('div')((
  {
    theme
  }
) => ({
  [`&.${classes.root}`]: {
    flexGrow: 1
  },

  [`& .${classes.typography}`]: {
    marginTop: theme.spacing(2)
  },

  [`& .${classes.avatar}`]: {
    padding: '10px',
    marginTop: '10px',
    marginBottom: '10px',
    marginLeft: 'auto',
    marginRight: 'auto'
  },

  [`& .${classes.link}`]: {
    textDecoration: 'none',
    marginLeft: 0
  },

  [`& .${classes.text}`]: {
    paddingLeft: 0,
    color: 'black'
  }
}))

function AvatarModal (props) {
  const { user } = props

  const url = window.location.href

  const [helpURL, setHelpURL] = useState(user.helpURL)
  const [openChangeCourseDialog, setOpenChangeCourseDialog] = useState(false)

  const Admin = () => (
    <>
      <Link style={{ textDecoration: 'none' }} href='/admin'>
        <ListItemButton>
          <ListItemIcon>
            <Lock />
          </ListItemIcon>
          <ListItemText inset primary='Admin' className={classes.text} />
        </ListItemButton>
      </Link>
      <Divider />
    </>
  )

  const SwitchCourses = () => (
    <>
      <ListItemButton onClick={() => setOpenChangeCourseDialog(true)}>
        <ListItemIcon>
          <Launch />
        </ListItemIcon>
        <ListItemText inset primary='Switch courses' className={classes.text} />
      </ListItemButton>
      <Dialog
        onClose={() => setOpenChangeCourseDialog(false)}
        open={openChangeCourseDialog}
      >
        <DialogTitle>Select a course</DialogTitle>
        <List>
          {user.relatedCourses.map((course, i) => (
            <Link
              style={{ textDecoration: 'none' }}
              href={`/courses/${course.course_id}`}
              key={i}
            >
              <ListItemButton>
                <ListItemText inset primary={course.course_name} className={classes.text} />
              </ListItemButton>
            </Link>
          ))}
        </List>
      </Dialog>
      <Divider />
    </>
  )

  useEffect(() => {
    const getContextHelpUrl = (url) => {
      let target
      if (url.includes('grades')) {
        target = viewHelpURLs.gd
      } else if (url.includes('assignments')) {
        target = viewHelpURLs.ap
      } else if (url.includes('resources')) {
        target = viewHelpURLs.ra
      } else {
        target = viewHelpURLs.home
      }
      return target || viewHelpURLs.home
    }
    // In the case no help is defined, use the default help page which *should* be
    setHelpURL(getContextHelpUrl(url))
  }, [url])

  return (
    <Root className={classes.root}>
      <Grid container>
        <Grid size={{ xs: 4 }}>
          <Avatar className={classes.avatar}>
            {user.initials}
          </Avatar>
        </Grid>
        <Grid size={{ xs: 8 }}>
          <Stack>
            <Typography className={classes.typography}>
              Signed in as
            </Typography>
            <Typography
              className={classes.typography}
              variant='subtitle1'
              style={{ marginTop: 0 }}
            >
              {user.displayName}
            </Typography>
          </Stack>
        </Grid>
        <Grid size={{ xs: 12 }}>
          <List>
            <Divider />
            <Link style={{ textDecoration: 'none' }} href={helpURL} target='_blank' rel='noopener noreferrer'>
              <ListItemButton>
                <ListItemIcon>
                  <HelpOutlineIcon />
                </ListItemIcon>
                <ListItemText inset primary='Help' className={classes.text} />
              </ListItemButton>
            </Link>
            <Divider />
            {
              user.admin
                ? Admin()
                : null
            }
            {
              user.relatedCourses.length > 1
                ? SwitchCourses()
                : null
            }
            {
              user.logoutURL !== ''
                ? (
                  <Box component='form' method='post' action={user.logoutURL}>
                    <Box component='input' type='hidden' name='csrfmiddlewaretoken' value={Cookie.get('csrftoken')} />
                    <ListItemButton component='button' type='submit' sx={{ width: '100%' }}>
                      <ListItemIcon>
                        <LogoutIcon />
                      </ListItemIcon>
                      <ListItemText inset primary='Logout' className={classes.text} />
                    </ListItemButton>
                  </Box>
                  )
                : null
            }
          </List>
        </Grid>
      </Grid>
    </Root>
  )
}

export default (AvatarModal)
