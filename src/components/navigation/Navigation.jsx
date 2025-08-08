import { AppBar, Toolbar, Button, Typography, Box } from '@mui/material';
import { useNavigate, useLocation } from 'react-router-dom';

const Navigation = () => {
  const navigate = useNavigate();
  const location = useLocation();

  return (
    <AppBar position="static" sx={{ mb: 3 }}>
      <Toolbar>
        <Typography variant="h6" component="div" sx={{ flexGrow: 1 }}>
          AI Job Platform
        </Typography>
        <Box>
          <Button
            color="inherit"
            onClick={() => navigate('/candidate')}
            sx={{
              backgroundColor:
                location.pathname === '/candidate' ? 'rgba(255,255,255,0.1)' : 'transparent',
            }}
          >
            Candidate
          </Button>
          <Button
            color="inherit"
            onClick={() => navigate('/recruiter')}
            sx={{
              backgroundColor:
                location.pathname === '/recruiter' ? 'rgba(255,255,255,0.1)' : 'transparent',
            }}
          >
            Recruiter
          </Button>
        </Box>
      </Toolbar>
    </AppBar>
  );
};

export default Navigation;